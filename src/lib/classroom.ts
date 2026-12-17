import "server-only";
import { sql } from "@/lib/db";

// Data access for the classroom app. Server-only.

export type ClassRow = { id: number; name: string; teacher_name: string; pulse_reset_at: string; owner_id: string };
export type RequestRow = {
  id: number;
  text: string;
  author: string | null;
  author_class: string | null;
  me_too: number;
  reply: string | null;
  done: boolean;
  created_at: string;
};
export type FeedbackRow = {
  id: number;
  comment: string | null;
  author_class: string | null;
  needs: string[]; // what the student asked the teacher to do (keys from lib/needs.ts)
  created_at: string;
};
export type PulseKind = "got_it" | "lost" | "too_fast" | "want_practice";

export const PULSE_KINDS: { kind: PulseKind; label: string; emoji: string }[] = [
  { kind: "got_it", label: "הבנתי", emoji: "👍" },
  { kind: "lost", label: "לא הבנתי", emoji: "🤔" },
  { kind: "too_fast", label: "מהר מדי", emoji: "🐢" },
  { kind: "want_practice", label: "רוצה עוד תרגול", emoji: "💪" },
];

// Clicks older than this don't count on the meter.
export const PULSE_WINDOW_MINUTES = 10;

export function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function listClasses(): Promise<ClassRow[]> {
  const rows = await sql`
    select id, name, teacher_name, pulse_reset_at, owner_id from classes order by created_at desc limit 50`;
  return rows as ClassRow[];
}

// A student sees their own timetable: every subject of their class, plus the demo class.
export async function listClassesForStudent(className: string | null): Promise<ClassRow[]> {
  if (!className) return listClasses();
  const rows = await sql`
    select id, name, teacher_name, pulse_reset_at, owner_id from classes
    where name like ${className + " ·"} || '%' or name = 'כיתת ניסיון'
    order by name limit 50`;
  // A class nobody made subjects for yet: show everything, so the student is not stuck.
  return (rows.length > 1 ? rows : await listClasses()) as ClassRow[];
}

export async function getClass(id: number): Promise<ClassRow | null> {
  const rows = await sql`
    select id, name, teacher_name, pulse_reset_at, owner_id from classes where id = ${id}`;
  return (rows[0] as ClassRow) ?? null;
}

export async function listRequests(classId: number): Promise<RequestRow[]> {
  const rows = await sql`
    select id, text, author, author_class, me_too, reply, done, created_at from requests
    where class_id = ${classId}
    order by done asc, me_too desc, created_at desc
    limit 100`;
  return rows as RequestRow[];
}

export async function pulseCounts(classId: number): Promise<Record<PulseKind, number>> {
  const rows = (await sql`
    select p.kind, count(*)::int as n
    from pulses p join classes c on c.id = p.class_id
    where p.class_id = ${classId}
      and p.created_at > greatest(c.pulse_reset_at, now() - make_interval(mins => ${PULSE_WINDOW_MINUTES}))
    group by p.kind`) as { kind: PulseKind; n: number }[];
  const counts = { got_it: 0, lost: 0, too_fast: 0, want_practice: 0 };
  for (const row of rows) counts[row.kind] = row.n;
  return counts;
}

// The need most students asked for today (Israel time), or null.
export async function topNeedToday(classId: number): Promise<{ need: string; count: number } | null> {
  const rows = (await sql`
    select n as need, count(*)::int as count
    from feedback, unnest(needs) as n
    where class_id = ${classId}
      and (created_at at time zone 'Asia/Jerusalem')::date = (now() at time zone 'Asia/Jerusalem')::date
    group by n order by count desc limit 1`) as { need: string; count: number }[];
  return rows[0] ?? null;
}

// The latest "how did the lesson go" taps, newest first (anonymous).
export async function listPulses(classId: number, limit = 30): Promise<{ kind: PulseKind; created_at: string }[]> {
  const rows = await sql`
    select kind, created_at from pulses where class_id = ${classId} order by created_at desc limit ${limit}`;
  return rows as { kind: PulseKind; created_at: string }[];
}

export async function feedbackSummary(classId: number) {
  // How many students asked for each thing, most requested first.
  const needCounts = (await sql`
    select n as need, count(*)::int as count
    from feedback, unnest(needs) as n
    where class_id = ${classId}
    group by n order by count desc`) as { need: string; count: number }[];
  const [stats] = (await sql`select count(*)::int as n from feedback where class_id = ${classId}`) as { n: number }[];
  const recent = (await sql`
    select id, comment, author_class, needs, created_at from feedback
    where class_id = ${classId}
    order by created_at desc limit 30`) as FeedbackRow[];
  return { count: stats.n, needCounts, recent };
}

// ----- Private chat -----

export type ThreadRow = {
  anonymous: boolean;
  student_class: string | null;
  id: number;
  student_name: string;
  teacher_unread: number;
  last_message_at: string;
  last_text: string | null;
};
export type MessageRow = { id: number; from_teacher: boolean; text: string; created_at: string };

// Each student has up to two threads per class: a named one and an anonymous one.
export async function getThreadForUser(classId: number, userId: string, anonymous = false) {
  const rows = await sql`
    select id, student_name from chat_threads
    where class_id = ${classId} and user_id = ${userId} and anonymous = ${anonymous}`;
  return (rows[0] as { id: number; student_name: string }) ?? null;
}

// Has this student written to the teacher at all in this class? (either thread)
export async function hasAnyThread(classId: number, userId: string): Promise<boolean> {
  const rows = await sql`
    select 1 from chat_threads where class_id = ${classId} and user_id = ${userId} limit 1`;
  return rows.length > 0;
}

// Students this class has no private conversation with yet (the teacher can open one).
export async function listStudentsWithoutThread(classId: number): Promise<{ user_id: string; name: string; class: string | null }[]> {
  const rows = await sql`
    select p.user_id, p.name, p.class from profiles p
    where p.role = 'student'
      and not exists (select 1 from chat_threads t where t.class_id = ${classId} and t.user_id = p.user_id and not t.anonymous)
    order by p.name`;
  return rows as { user_id: string; name: string; class: string | null }[];
}

export async function getThread(classId: number, threadId: number) {
  const rows = await sql`
    select t.id, t.student_name, t.anonymous, p.class as student_class
    from chat_threads t left join profiles p on p.user_id = t.user_id
    where t.class_id = ${classId} and t.id = ${threadId}`;
  return (rows[0] as { id: number; student_name: string; anonymous: boolean; student_class: string | null }) ?? null;
}

// What the teacher is allowed to see as the name of a conversation.
export function threadLabel(t: { anonymous: boolean; student_name: string; student_class: string | null }): string {
  if (!t.anonymous) return t.student_name;
  return t.student_class ? `תלמיד/ה אנונימי/ת · ${t.student_class}` : "תלמיד/ה אנונימי/ת";
}

export async function listThreads(classId: number): Promise<ThreadRow[]> {
  const rows = await sql`
    select t.id, t.student_name, t.anonymous, p.class as student_class, t.teacher_unread, t.last_message_at,
      (select m.text from chat_messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last_text
    from chat_threads t
    left join profiles p on p.user_id = t.user_id
    where t.class_id = ${classId}
    order by t.last_message_at desc`;
  return rows as ThreadRow[];
}

export async function listMessages(threadId: number): Promise<MessageRow[]> {
  const rows = await sql`
    select id, from_teacher, text, created_at from chat_messages
    where thread_id = ${threadId} order by created_at asc limit 300`;
  return rows as MessageRow[];
}

export async function unreadTotal(classId: number): Promise<number> {
  const [row] = await sql`
    select coalesce(sum(teacher_unread), 0)::int as n from chat_threads where class_id = ${classId}`;
  return row.n as number;
}

export async function markThreadRead(threadId: number) {
  await sql`update chat_threads set teacher_unread = 0 where id = ${threadId}`;
}

// ----- Feedback limit -----

// The daily limit is a switch in app_settings (feedback_daily_limit = 'on' | 'off').
export async function feedbackLimitOn(): Promise<boolean> {
  const rows = await sql`select value from app_settings where key = 'feedback_daily_limit'`;
  return rows[0]?.value === "on";
}

// With the limit on, a student may send one message per teacher per day (Israel time).
export async function hasFeedbackToday(userId: string, teacherId: string): Promise<boolean> {
  if (!(await feedbackLimitOn())) return false;
  const rows = await sql`
    select 1 from feedback
    where user_id = ${userId} and teacher_id = ${teacherId}
      and day = (now() at time zone 'Asia/Jerusalem')::date`;
  return rows.length > 0;
}

// ----- Moderator: anonymous posts with the real author -----

export type ModeratedPost = {
  id: number;
  kind: "request" | "feedback";
  text: string;
  needs: string[] | null;
  shown_author: string | null; // what everyone else sees ("אנונימי" when null)
  author_class: string | null;
  real_name: string | null; // the real user - only the moderator ever sees this
  class_name: string;
  teacher_name: string;
  created_at: string;
};

export async function listModeratedPosts(): Promise<ModeratedPost[]> {
  const rows = await sql`
    select * from (
      select r.id, 'request' as kind, r.text, null::text[] as needs, r.author as shown_author, r.author_class,
             p.name as real_name, c.name as class_name, c.teacher_name, r.created_at
      from requests r join classes c on c.id = r.class_id left join profiles p on p.user_id = r.user_id
      union all
      select f.id, 'feedback' as kind, coalesce(f.comment, '') as text, f.needs, null as shown_author, f.author_class,
             p.name as real_name, c.name as class_name, c.teacher_name, f.created_at
      from feedback f join classes c on c.id = f.class_id left join profiles p on p.user_id = f.user_id
    ) x order by created_at desc limit 200`;
  return rows as ModeratedPost[];
}

// Messages this teacher already reported, as "kind:id".
export async function reportedKeys(classId: number): Promise<Set<string>> {
  const rows = await sql`select kind, item_id from reports where class_id = ${classId}`;
  return new Set(rows.map((r) => `${r.kind}:${r.item_id}`));
}

export type ReportRow = {
  id: number;
  kind: "request" | "feedback";
  text: string;
  needs: string[] | null;
  shown_author: string | null;
  author_class: string | null;
  real_name: string | null;
  class_name: string;
  reporter_name: string;
  created_at: string;
};

export async function listOpenReports(): Promise<ReportRow[]> {
  const rows = await sql`
    select rp.id, rp.kind, coalesce(r.text, f.comment, '') as text, f.needs, r.author as shown_author,
           coalesce(r.author_class, f.author_class) as author_class, p.name as real_name,
           c.name as class_name, t.name as reporter_name, rp.created_at
    from reports rp
    join classes c on c.id = rp.class_id
    left join requests r on rp.kind = 'request' and r.id = rp.item_id
    left join feedback f on rp.kind = 'feedback' and f.id = rp.item_id
    left join profiles p on p.user_id = coalesce(r.user_id, f.user_id)
    left join profiles t on t.user_id = rp.reporter_id
    where not rp.resolved order by rp.created_at desc limit 100`;
  return rows as ReportRow[];
}

export type FlaggedRow = {
  id: number;
  kind: "threat" | "disrespect";
  text: string;
  created_at: string;
  name: string | null;
  user_class: string | null;
  class_name: string | null;
  blocked_until: string | null;
};

// Messages the respect filter stopped, for the moderator.
export async function listFlagged(): Promise<FlaggedRow[]> {
  const rows = await sql`
    select f.id, f.kind, f.text, f.created_at, p.name, p.class as user_class, c.name as class_name,
      (select w.until from write_blocks w where w.user_id = f.user_id and w.until > now()) as blocked_until
    from flagged_messages f
    left join profiles p on p.user_id = f.user_id
    left join classes c on c.id = f.class_id
    where not f.resolved
    order by f.created_at desc limit 100`;
  return rows as FlaggedRow[];
}

export type AnnouncementRow = { id: number; text: string; created_at: string; this_week: boolean; views: number };

// this_week: since Sunday (Israel time). views: how many students saw it.
export async function listAnnouncements(classId: number, limit = 20): Promise<AnnouncementRow[]> {
  const rows = await sql`
    select a.id, a.text, a.created_at,
      (a.created_at >= (date_trunc('week', (now() at time zone 'Asia/Jerusalem') + interval '1 day') - interval '1 day')
        at time zone 'Asia/Jerusalem') as this_week,
      (select count(*)::int from announcement_views v where v.announcement_id = a.id) as views
    from announcements a
    where a.class_id = ${classId} order by a.created_at desc limit ${limit}`;
  return rows as AnnouncementRow[];
}

// Private to the teacher who wrote it.
export async function getNotes(classId: number, userId: string, month: string): Promise<string> {
  const rows = await sql`
    select body from teacher_notes where class_id = ${classId} and user_id = ${userId} and month = ${month}`;
  return (rows[0]?.body as string) ?? "";
}

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function currentMonth(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jerusalem" }).slice(0, 7);
}

// Months in which this teacher wrote notes for the class, newest first.
export async function listNoteMonths(classId: number, userId: string): Promise<{ month: string; preview: string }[]> {
  const rows = await sql`
    select month, left(body, 80) as preview from teacher_notes
    where class_id = ${classId} and user_id = ${userId} and body <> ''
    order by month desc limit 36`;
  return rows as { month: string; preview: string }[];
}

export const REMINDER_DAYS = 14;

// True when a student hasn't sent feedback to this class for two weeks
// (or never did, and has had an account for two weeks).
export async function needsFeedbackReminder(userId: string, classId: number): Promise<boolean> {
  const rows = await sql`
    select (
      coalesce(
        (select max(created_at) from feedback where user_id = ${userId} and class_id = ${classId}),
        (select created_at from profiles where user_id = ${userId})
      ) < now() - make_interval(days => ${REMINDER_DAYS})
    ) as due`;
  return rows[0]?.due === true;
}
