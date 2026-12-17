import "server-only";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

// Very simple access control for a one-day demo (no passwords, no accounts):
// - Teacher: knows the class's 4-digit code; once entered it is kept in a cookie.
// - Student chat: a random token in a cookie identifies the student's private conversation.

const YEAR = 60 * 60 * 24 * 365;
const teacherCookie = (classId: number) => `teacher_${classId}`;
const studentCookie = (classId: number) => `student_${classId}`;

export function newTeacherCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

async function codeFor(classId: number): Promise<string | null> {
  const rows = await sql`select teacher_code from classes where id = ${classId}`;
  return (rows[0]?.teacher_code as string) ?? null;
}

export async function isTeacher(classId: number): Promise<boolean> {
  const saved = (await cookies()).get(teacherCookie(classId))?.value;
  if (!saved) return false;
  return saved === (await codeFor(classId));
}

export async function getTeacherCode(classId: number): Promise<string | null> {
  return (await isTeacher(classId)) ? codeFor(classId) : null;
}

// Returns true if the code was right (and remembers it).
export async function loginTeacher(classId: number, code: string): Promise<boolean> {
  if (code !== (await codeFor(classId))) return false;
  await rememberTeacher(classId, code);
  return true;
}

export async function rememberTeacher(classId: number, code: string) {
  (await cookies()).set(teacherCookie(classId), code, { httpOnly: true, sameSite: "lax", maxAge: YEAR, path: "/" });
}

export async function getStudentToken(classId: number): Promise<string | null> {
  return (await cookies()).get(studentCookie(classId))?.value ?? null;
}

export async function rememberStudent(classId: number, token: string) {
  (await cookies()).set(studentCookie(classId), token, { httpOnly: true, sameSite: "lax", maxAge: YEAR, path: "/" });
}
