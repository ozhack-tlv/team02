import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";

// Simple login for a one-day demo:
// - Students: a name + the shared student code (kept hashed-free in app_settings, set by the team).
// - Teachers: ready-made accounts (username + password, stored hashed in `profiles`).
// The session is a signed cookie. The signing secret comes from process.env.

export type Role = "teacher" | "student" | "moderator";
export type Me = { id: string; name: string; role: Role; className: string | null };

const COOKIE = "session";
const MONTH = 60 * 60 * 24 * 30;

function secret(): string {
  const s = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!s) throw new Error("חסר NEON_AUTH_COOKIE_SECRET בהגדרות");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(scryptSync(password, salt, 32).toString("hex"));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function startSession(userId: string) {
  const value = `${Buffer.from(userId).toString("base64url")}.${sign(userId)}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MONTH,
    path: "/",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

async function sessionUserId(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [encoded, sig] = raw.split(".");
  if (!encoded || !sig) return null;
  const userId = Buffer.from(encoded, "base64url").toString();
  return safeEqual(sig, sign(userId)) ? userId : null;
}

export async function getMe(): Promise<Me | null> {
  const userId = await sessionUserId();
  if (!userId) return null;
  const rows = await sql`select name, role, class from profiles where user_id = ${userId}`;
  if (!rows[0]) return null;
  return { id: userId, name: rows[0].name as string, role: rows[0].role as Role, className: (rows[0].class as string | null) ?? null };
}

export async function requireMe(): Promise<Me> {
  const me = await getMe();
  if (!me) redirect("/");
  return me;
}

// True if this user is a teacher who owns the class.
export async function ownsClass(me: Me, classId: number): Promise<boolean> {
  if (me.role !== "teacher") return false;
  const rows = await sql`select 1 from classes where id = ${classId} and owner_id = ${me.id}`;
  return rows.length > 0;
}

// The moderator (not a teacher) may break anonymity to stop bullying. Teachers never can.
export async function getModerator(): Promise<Me | null> {
  const me = await getMe();
  return me && me.role === "moderator" ? me : null;
}
