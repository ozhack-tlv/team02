"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { parseId, type PulseKind } from "@/lib/classroom";

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

// Teacher creates a class, then goes straight to the teacher dashboard.
export async function createClass(formData: FormData) {
  const name = text(formData, "name", 80);
  const teacher = text(formData, "teacher", 80);
  if (!name || !teacher) return;
  const rows = await sql`
    insert into classes (name, teacher_name) values (${name}, ${teacher}) returning id`;
  revalidatePath("/");
  redirect(`/c/${rows[0].id}/teacher`);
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
  if (!classId || !id) return;
  await sql`update requests set reply = ${reply} where id = ${id} and class_id = ${classId}`;
  revalidatePath(`/c/${classId}`, "layout");
}

export async function toggleDone(formData: FormData) {
  const classId = parseId(String(formData.get("classId")));
  const id = parseId(String(formData.get("id")));
  if (!classId || !id) return;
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
  if (!classId) return;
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
