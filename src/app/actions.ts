"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getThread, getThreadByToken, markThreadRead, parseId, type PulseKind } from "@/lib/classroom";
import { getStudentToken, isTeacher, loginTeacher, newTeacherCode, rememberStudent, rememberTeacher } from "@/lib/auth";

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

// Teacher creates a class, then goes straight to the teacher dashboard.
export async function createClass(formData: FormData) {
  const name = text(formData, "name", 80);
  const teacher = text(formData, "teacher", 80);
  if (!name || !teacher) return;
  const code = newTeacherCode();
  const rows = await sql`
    insert into classes (name, teacher_name, teacher_code)
    values (${name}, ${teacher}, ${code}) returning id`;
  await rememberTeacher(rows[0].id, code);
  revalidatePath("/");
  redirect(`/c/${rows[0].id}/teacher`);
}

// Teacher enters the class code to open the teacher pages.
export async function teacherLogin(_prev: string | null, formData: FormData): Promise<string | null> {
  const classId = parseId(String(formData.get("classId")));
  const code = text(formData, "code", 10);
  if (!classId) return "כיתה לא נמצאה";
  if (!(await loginTeacher(classId, code))) return "קוד שגוי, נסו שוב";
  revalidatePath(`/c/${classId}`, "layout");
  return null;
}

// ----- Requests -----

export async function addRequest(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "text", 300);
  const author = text(formData, "author", 80) || null;
  if (!classId || !body) return;
  await sql`insert into requests (class_id, text, author) values (${classId}, ${body}, ${author})`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function meToo(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id) return;
  await sql`update requests set me_too = me_too + 1 where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function replyRequest(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  const reply = text(formData, "reply", 300) || null;
  if (!classId || !id || !(await isTeacher(classId))) return;
  await sql`update requests set reply = ${reply} where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function toggleDone(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id || !(await isTeacher(classId))) return;
  await sql`update requests set done = not done where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

// ----- Understanding meter -----

const KINDS: PulseKind[] = ["got_it", "lost", "too_fast", "need_break"];

export async function sendPulse(classId: number, kind: PulseKind) {
  if (!parseId(String(classId)) || !KINDS.includes(kind)) return;
  await sql`insert into pulses (class_id, kind) values (${classId}, ${kind})`;
  revalidatePath(`/c/${classId}/teacher`);
}

export async function resetPulse(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  if (!classId || !(await isTeacher(classId))) return;
  await sql`update classes set pulse_reset_at = now() where id = ${classId}`;
  revalidatePath(`/c/${classId}/teacher`);
}

// ----- Lesson feedback -----

export async function addFeedback(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const rating = Number(formData.get("rating"));
  const comment = text(formData, "comment", 300) || null;
  if (!classId || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
  await sql`insert into feedback (class_id, rating, comment) values (${classId}, ${rating}, ${comment})`;
  revalidatePath(`/c/${classId}/teacher`);
}

// ----- Private chat -----

// Student opens a private conversation with the teacher (a name, no password).
export async function startChat(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const name = text(formData, "name", 80);
  if (!classId || !name) return;
  const token = crypto.randomUUID();
  await sql`insert into chat_threads (class_id, student_name, token) values (${classId}, ${name}, ${token})`;
  await rememberStudent(classId, token);
  revalidatePath(`/c/${classId}/chat`);
}

export async function sendStudentMessage(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const body = text(formData, "text", 500);
  if (!classId || !body) return;
  const token = await getStudentToken(classId);
  const thread = token ? await getThreadByToken(classId, token) : null;
  if (!thread) return;
  await sql`insert into chat_messages (thread_id, from_teacher, text) values (${thread.id}, false, ${body})`;
  await sql`update chat_threads set teacher_unread = teacher_unread + 1, last_message_at = now() where id = ${thread.id}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function sendTeacherMessage(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const threadId = parseId(String(formData.get("threadId")));
  const body = text(formData, "text", 500);
  if (!classId || !threadId || !body || !(await isTeacher(classId))) return;
  const thread = await getThread(classId, threadId);
  if (!thread) return;
  await sql`insert into chat_messages (thread_id, from_teacher, text) values (${thread.id}, true, ${body})`;
  await sql`update chat_threads set last_message_at = now() where id = ${thread.id}`;
  await markThreadRead(thread.id);
  revalidatePath(`/c/${classId}`, "layout");
}
