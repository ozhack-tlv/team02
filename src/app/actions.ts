"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getThread, getThreadForUser, markThreadRead, parseId, type PulseKind } from "@/lib/classroom";
import { ownsClass, requireMe } from "@/lib/auth";

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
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
  // Anonymous means no name - but then the class is required. The real user is kept for the moderator.
  if (!author && !authorClass) return { ok: false, message: "כדי לשלוח בעילום שם צריך לכתוב את הכיתה שלכם" };
  await sql`
    insert into requests (class_id, text, author, author_class, user_id)
    values (${classId}, ${body}, ${author}, ${authorClass}, ${me.id})`;
  revalidatePath(`/c/${classId}`, "layout");
  return { ok: true };
}

export async function meToo(formData: FormData) {
  await requireMe();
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

const KINDS: PulseKind[] = ["got_it", "lost", "too_fast", "need_break"];

export async function sendPulse(classId: number, kind: PulseKind) {
  await requireMe();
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
  const rating = Number(formData.get("rating"));
  const comment = text(formData, "comment", 300);
  const authorClass = text(formData, "authorClass", 20);
  const verdict = formData.get("verdict");
  if (!classId || !Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, message: "חסר דירוג" };
  if (verdict !== "good" && verdict !== "bad") return { ok: false, message: "בחרו אם השיעור היה טוב או לא טוב" };
  if (!comment) return { ok: false, message: "כתבו למה (בכמה מילים)" };
  if (!authorClass) return { ok: false, message: "המשוב אנונימי, ולכן צריך לכתוב את הכיתה שלכם" };

  // The unique index (user, teacher, day) makes a second feedback the same day a no-op.
  const inserted = await sql`
    insert into feedback (class_id, rating, comment, verdict, author_class, user_id, teacher_id)
    select ${classId}, ${rating}, ${comment}, ${verdict}, ${authorClass}, ${me.id}, c.owner_id from classes c where c.id = ${classId}
    on conflict (user_id, teacher_id, day) do nothing
    returning id`;
  revalidatePath(`/c/${classId}`, "layout");
  if (!inserted.length) return { ok: false, message: "כבר נתתם משוב למורה הזה היום. אפשר שוב מחר 🙂" };
  return { ok: true };
}

// ----- Private chat -----

// The student's thread is created automatically on their first message.
export async function sendStudentMessage(formData: FormData) {
  const me = await requireMe();
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "text", 500);
  if (!classId || !body) return;

  let thread = await getThreadForUser(classId, me.id);
  if (!thread) {
    await sql`
      insert into chat_threads (class_id, student_name, user_id)
      select ${classId}, ${me.name}, ${me.id} where exists (select 1 from classes where id = ${classId})
      on conflict (class_id, user_id) do nothing`;
    thread = await getThreadForUser(classId, me.id);
  }
  if (!thread) return;
  await sql`insert into chat_messages (thread_id, from_teacher, text) values (${thread.id}, false, ${body})`;
  await sql`update chat_threads set teacher_unread = teacher_unread + 1, last_message_at = now() where id = ${thread.id}`;
  revalidatePath(`/c/${classId}`, "layout");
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
