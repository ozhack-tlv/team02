"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { MONTH_RE, getThread, getThreadForUser, hasFeedbackToday, markThreadRead, parseId, type PulseKind } from "@/lib/classroom";
import { getModerator, ownsClass, requireMe } from "@/lib/auth";
import { classify } from "@/lib/respect";
import { NEED_LABELS, isNeedKey } from "@/lib/needs";

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

// A threat or an insult aimed at a teacher costs a day of writing, and the moderator is told.
const BLOCK_SECONDS = 24 * 60 * 60;

function waitText(seconds: number): string {
  if (seconds > 3600) return `בעוד ${Math.ceil(seconds / 3600)} שעות`;
  if (seconds > 60) return `בעוד ${Math.ceil(seconds / 60)} דקות`;
  return `בעוד ${seconds} שניות`;
}

// Students only: refuse while blocked; a disrespectful text is not saved and blocks writing for a minute.
// Returns a message for the student, or null when the text may be saved.
async function guardWrite(me: { id: string; role: string }, classId: number | null, ...texts: string[]): Promise<string | null> {
  if (me.role !== "student") return null;
  const blocked = await sql`
    select ceil(extract(epoch from (until - now())))::int as left from write_blocks
    where user_id = ${me.id} and until > now()`;
  if (blocked[0]) return `אי אפשר לכתוב כרגע. אפשר שוב ${waitText(blocked[0].left as number)}`;
  const offence = classify(...texts);
  if (offence) {
    await sql`
      insert into write_blocks (user_id, until) values (${me.id}, now() + make_interval(secs => ${BLOCK_SECONDS}))
      on conflict (user_id) do update set until = excluded.until`;
    await sql`
      insert into flagged_messages (user_id, class_id, kind, text)
      values (${me.id}, ${classId}, ${offence}, ${texts.filter(Boolean).join(" ").slice(0, 500)})`;
    revalidatePath("/moderator");
    return offence === "threat"
      ? "ההודעה לא נשלחה. יש בה איום, והיא הועברה למודרטור של בית הספר. אי אפשר לכתוב באתר ביממה הקרובה."
      : "ההודעה לא נשלחה כי היא לא מכבדת. היא הועברה למודרטור, ואי אפשר לכתוב באתר ביממה הקרובה.";
  }
  return null;
}

// Only a teacher can create a class; it belongs to that teacher.
export async function createClass(formData: FormData) {
  const me = await requireMe();
  if (me.role !== "teacher") return;
  const name = text(formData, "name", 80);
  if (!name) return;
  const rows = await sql`
    insert into classes (name, teacher_name, owner_id)
    values (${name}, ${me.name}, ${me.id}) returning id`;
  revalidatePath("/");
  redirect(`/c/${rows[0].id}/teacher`);
}

// ----- Requests -----

export async function addRequest(formData: FormData): Promise<{ ok: boolean; message?: string }> {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "text", 300);
  const author = text(formData, "author", 80) || null;
  const authorClass = text(formData, "authorClass", 20) || null;
  if (!classId || !body) return { ok: false, message: "חסר טקסט" };
  if (me.role !== "student") return { ok: false, message: "רק תלמידים שולחים בקשות" };
  const blockedMsg = await guardWrite(me, classId, body, author ?? "");
  if (blockedMsg) return { ok: false, message: blockedMsg };
  // Anonymous means no name - but then the class is required. The real user is kept for the moderator.
  if (!author && !authorClass) return { ok: false, message: "כדי לשלוח בעילום שם צריך לכתוב את הכיתה שלכם" };
  await sql`
    insert into requests (class_id, text, author, author_class, user_id)
    values (${classId}, ${body}, ${author}, ${authorClass}, ${me.id})`;
  revalidatePath(`/c/${classId}`, "layout");
  return { ok: true };
}

export async function meToo(formData: FormData) {
  const me = await requireMe();
  if (me.role !== "student") return;
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id) return;
  await sql`update requests set me_too = me_too + 1 where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function replyRequest(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  const reply = text(formData, "reply", 300) || null;
  if (!classId || !id || !(await ownsClass(me, classId))) return;
  await sql`update requests set reply = ${reply} where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function toggleDone(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id || !(await ownsClass(me, classId))) return;
  await sql`update requests set done = not done where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

// ----- Understanding meter -----

const KINDS: PulseKind[] = ["got_it", "lost", "too_fast", "want_practice"];

export async function sendPulse(classId: number, kind: PulseKind) {
  const me = await requireMe();
  if (me.role !== "student") return;
  if (!parseId(String(classId)) || !KINDS.includes(kind)) return;
  await sql`insert into pulses (class_id, kind) values (${classId}, ${kind})`;
  revalidatePath(`/c/${classId}/teacher`);
}

export async function resetPulse(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  if (!classId || !(await ownsClass(me, classId))) return;
  await sql`update classes set pulse_reset_at = now() where id = ${classId}`;
  revalidatePath(`/c/${classId}/teacher`);
}

// ----- Lesson feedback (one per student per teacher per day) -----

export async function addFeedback(formData: FormData): Promise<{ ok: boolean; message?: string }> {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const authorClass = text(formData, "authorClass", 20);
  // What the student asks the teacher to do. Only known options are accepted.
  const needs = [...new Set(formData.getAll("need").map(String).filter(isNeedKey))];
  // "Other" comes with the student's own words, shown to the teacher at the start of the message.
  const otherText = needs.includes("other") ? text(formData, "otherText", 150) : "";
  if (needs.includes("other") && !otherText) return { ok: false, message: "כתבו מה היה עוזר לכם (אחר)" };
  const extra = text(formData, "comment", 300);
  const comment = (otherText ? `אחר: ${otherText}${extra ? ` | ${extra}` : ""}` : extra).slice(0, 460) || null;
  if (!classId) return { ok: false, message: "משהו השתבש" };
  if (me.role !== "student") return { ok: false, message: "רק תלמידים שולחים משוב" };
  const blockedMsg = await guardWrite(me, classId, comment ?? "");
  if (blockedMsg) return { ok: false, message: blockedMsg };
  if (!needs.length && !comment) return { ok: false, message: "בחרו לפחות דבר אחד שיעזור לכם, או כתבו כמה מילים" };
  if (!authorClass) return { ok: false, message: "זה אנונימי, ולכן צריך לכתוב את הכיתה שלכם" };

  const classRows = await sql`select owner_id from classes where id = ${classId}`;
  if (!classRows[0]) return { ok: false, message: "הכיתה לא נמצאה" };
  const teacherId = classRows[0].owner_id as string;
  // Daily limit (a switch in the database; off while the team is experimenting).
  if (await hasFeedbackToday(me.id, teacherId)) {
    return { ok: false, message: "כבר שלחתם למורה הזה היום. אפשר שוב מחר 🙂" };
  }
  await sql`
    insert into feedback (class_id, comment, needs, author_class, user_id, teacher_id)
    values (${classId}, ${comment}, ${needs}, ${authorClass}, ${me.id}, ${teacherId})`;
  revalidatePath(`/c/${classId}`, "layout");
  return { ok: true };
}

// ----- Private chat -----

// The student's thread is created automatically on their first message.
export async function sendStudentMessage(formData: FormData): Promise<string | null> {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "text", 500);
  if (!classId || !body) return null;
  const blockedMsg = await guardWrite(me, classId, body);
  if (blockedMsg) return blockedMsg;

  // "anon" means the teacher sees the class instead of a name; the real name stays in the row
  // so the moderator can still trace bullying.
  const anonymous = String(formData.get("anon") ?? "") === "1";
  let thread = await getThreadForUser(classId, me.id, anonymous);
  if (!thread) {
    await sql`
      insert into chat_threads (class_id, student_name, user_id, anonymous)
      select ${classId}, ${me.name}, ${me.id}, ${anonymous} where exists (select 1 from classes where id = ${classId})
      on conflict (class_id, user_id, anonymous) do nothing`;
    thread = await getThreadForUser(classId, me.id, anonymous);
  }
  if (!thread) return null;
  await sql`insert into chat_messages (thread_id, from_teacher, text) values (${thread.id}, false, ${body})`;
  await sql`update chat_threads set teacher_unread = teacher_unread + 1, last_message_at = now() where id = ${thread.id}`;
  revalidatePath(`/c/${classId}`, "layout");
  return null;
}

// A teacher reports a student's message to the moderator.
export async function reportPost(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  const kind = String(formData.get("kind"));
  if (!classId || !id || (kind !== "feedback" && kind !== "request") || !(await ownsClass(me, classId))) return;
  const found =
    kind === "feedback"
      ? await sql`select 1 from feedback where id = ${id} and class_id = ${classId}`
      : await sql`select 1 from requests where id = ${id} and class_id = ${classId}`;
  if (!found[0]) return;
  await sql`
    insert into reports (kind, item_id, class_id, reporter_id) values (${kind}, ${id}, ${classId}, ${me.id})
    on conflict do nothing`;
  revalidatePath(`/c/${classId}/teacher`, "layout");
  revalidatePath("/moderator");
}

// Moderator: close a report, optionally deleting the reported message too.
// Moderator: keep the student blocked for longer, lift the block, or close the case.
export async function actOnFlagged(formData: FormData) {
  await requireMe();
  if (!(await getModerator())) return;
  const id = parseId(String(formData.get("id")));
  const action = String(formData.get("action"));
  if (!id) return;
  const rows = await sql`select user_id from flagged_messages where id = ${id}`;
  const userId = rows[0]?.user_id as string | undefined;
  if (!userId) return;
  if (action === "week") {
    await sql`
      insert into write_blocks (user_id, until) values (${userId}, now() + interval '7 days')
      on conflict (user_id) do update set until = excluded.until`;
  }
  if (action === "unblock") await sql`delete from write_blocks where user_id = ${userId}`;
  await sql`update flagged_messages set resolved = true where id = ${id}`;
  revalidatePath("/moderator");
}

export async function resolveReport(formData: FormData) {
  await requireMe();
  if (!(await getModerator())) return;
  const id = parseId(String(formData.get("id")));
  if (!id) return;
  if (formData.get("delete") === "1") {
    const rows = await sql`select kind, item_id from reports where id = ${id}`;
    const r = rows[0];
    if (r?.kind === "feedback") await sql`delete from feedback where id = ${r.item_id as number}`;
    if (r?.kind === "request") await sql`delete from requests where id = ${r.item_id as number}`;
  }
  await sql`update reports set resolved = true where id = ${id}`;
  revalidatePath("/moderator");
  revalidatePath("/c", "layout");
}

// The teacher opens a private chat with a student who has not written first.
export async function openChatWith(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const studentId = String(formData.get("studentId") ?? "");
  if (!classId || !studentId || !(await ownsClass(me, classId))) return;
  const student = await sql`select name from profiles where user_id = ${studentId} and role = 'student'`;
  if (!student[0]) return;
  await sql`
    insert into chat_threads (class_id, student_name, user_id, anonymous)
    values (${classId}, ${student[0].name as string}, ${studentId}, false)
    on conflict (class_id, user_id, anonymous) do nothing`;
  const thread = await getThreadForUser(classId, studentId);
  if (!thread) return;
  revalidatePath(`/c/${classId}`, "layout");
  redirect(`/c/${classId}/teacher/chat/${thread.id}`);
}

export async function sendTeacherMessage(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const threadId = parseId(String(formData.get("threadId")));
  const body = text(formData, "text", 500);
  if (!classId || !threadId || !body || !(await ownsClass(me, classId))) return;
  const thread = await getThread(classId, threadId);
  if (!thread) return;
  await sql`insert into chat_messages (thread_id, from_teacher, text) values (${thread.id}, true, ${body})`;
  await sql`update chat_threads set last_message_at = now() where id = ${thread.id}`;
  await markThreadRead(thread.id);
  revalidatePath(`/c/${classId}`, "layout");
}

export async function postAnnouncement(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  let body = text(formData, "text", 500);
  // A reply to the most requested need of the day starts with that need.
  const need = String(formData.get("need") ?? "");
  if (isNeedKey(need)) body = `בנוגע ל"${NEED_LABELS[need]}": ${body}`;
  if (!classId || !body || !(await ownsClass(me, classId))) return;
  await sql`insert into announcements (class_id, text) values (${classId}, ${body})`;
  revalidatePath(`/c/${classId}`, "layout");
}

// A student's browser reports which announcements were on screen. Counted once per student.
export async function markAnnouncementsSeen(classId: number, ids: number[]) {
  const me = await requireMe();
  if (me.role !== "student") return;
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  if (!clean.length) return;
  await sql`
    insert into announcement_views (announcement_id, user_id)
    select a.id, ${me.id} from announcements a
    where a.class_id = ${classId} and a.id = any(${clean}::int[])
    on conflict do nothing`;
}

export async function deleteAnnouncement(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id || !(await ownsClass(me, classId))) return;
  await sql`delete from announcements where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function saveNotes(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "body", 10000);
  const month = String(formData.get("month") ?? "");
  if (!classId || !MONTH_RE.test(month) || !(await ownsClass(me, classId))) return;
  await sql`
    insert into teacher_notes (class_id, user_id, month, body) values (${classId}, ${me.id}, ${month}, ${body})
    on conflict (class_id, user_id, month) do update set body = ${body}, updated_at = now()`;
  revalidatePath(`/c/${classId}/teacher/notes`);
}
