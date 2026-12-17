"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { checkPassword, endSession, safeEqual, startSession } from "@/lib/auth";

const field = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);

// Student: name + the shared student code. The name becomes the student's identity.
export type StudentLoginState = { error: string | null; needClass: boolean };

export async function studentLogin(_prev: StudentLoginState, formData: FormData): Promise<StudentLoginState> {
  const name = field(formData, "name", 40);
  const code = field(formData, "code", 40);
  if (!name) return { error: "חסר שם", needClass: false };

  const rows = await sql`select value from app_settings where key = 'student_code'`;
  const expected = (rows[0]?.value as string) ?? "";
  if (!expected || !safeEqual(code, expected)) return { error: "הקוד שגוי", needClass: false };

  // A new student must register with a class; an existing student keeps the class on file.
  const userId = `s:${name.toLowerCase()}`;
  const className = field(formData, "class", 20);
  const existing = await sql`select 1 from profiles where user_id = ${userId}`;
  if (!existing[0]) {
    if (!className) return { error: "השם הזה עוד לא רשום. כתבו את הכיתה שלכם כדי להירשם, למשל י1", needClass: true };
    await sql`
      insert into profiles (user_id, name, role, class) values (${userId}, ${name}, 'student', ${className})
      on conflict (user_id) do nothing`;
  }
  await startSession(userId);
  redirect("/app");
}

// Teacher: a ready-made account (username + password); teachers and the moderator.
export async function teacherLogin(_prev: string | null, formData: FormData): Promise<string | null> {
  const username = field(formData, "username", 40).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const as = formData.get("as") === "moderator" ? "moderator" : "teacher";
  const rows = await sql`
    select user_id, password_hash from profiles where username = ${username} and role = ${as}`;
  const row = rows[0];
  if (!row || !row.password_hash || !checkPassword(password, row.password_hash as string)) {
    return "שם משתמש או סיסמה שגויים";
  }
  await startSession(row.user_id as string);
  redirect(as === "moderator" ? "/moderator" : "/app");
}

export async function signOut() {
  await endSession();
  redirect("/");
}
