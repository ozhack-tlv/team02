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
  rating: number;
  comment: string | null;
  author_class: string | null;
  verdict: "good" | "bad" | null;
  created_at: string;
};
export type PulseKind = "got_it" | "lost" | "too_fast" | "need_break";

export const PULSE_KINDS: { kind: PulseKind; label: string; emoji: string }[] = [
  { kind: "got_it", label: "הבנתי", emoji: "👍" },
  { kind: "lost", label: "לא הבנתי", emoji: "🤔" },
  { kind: "too_fast", label: "מהר מדי", emoji: "🐢" },
  { kind: "need_break", label: "צריך הפסקה", emoji: "☕" },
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
  const counts = { got_it: 0, lost: 0, too_fast: 0, need_break: 0 };
  for (const row of rows) counts[row.kind] = row.n;
  return counts;
}

export async function feedbackSummary(classId: number) {
  const [stats] = (await sql`
    select count(*)::int as n, coalesce(round(avg(rating)::numeric, 1), 0)::float as avg,
      count(*) filter (where verdict = 'good')::int as good,
      count(*) filter (where verdict = 'bad')::int as bad
    from feedback where class_id = ${classId}`) as { n: number; avg: number; good: number; bad: number }[];
  const recent = (await sql`
    select id, rating, comment, author_class, verdict, created_at from feedback
    where class_id = ${classId}
    order by created_at desc limit 30`) as FeedbackRow[];
  return { count: stats.n, average: stats.avg, good: stats.good, bad: stats.bad, recent };
}

// ----- Private chat -----

export type ThreadRow = {
  id: number;
  student_name: string;
  teacher_unread: number;
  last_message_at: string;
  last_text: string | null;
};
export type MessageRow = { id: number; from_teacher: boolean; text: string; created_at: string };

export async function getThreadForUser(classId: number, userId: string) {
  const rows = await sql`
    select id, student_name from chat_threads where class_id = ${classId} and user_id = ${userId}`;
  return (rows[0] as { id: number; student_name: string }) ?? null;
}

export async function getThread(classId: number, threadId: number) {
  const rows = await sql`
    select id, student_name from chat_threads where class_id = ${classId} and id = ${threadId}`;
  return (rows[0] as { id: number; student_name: string }) ?? null;
}

export async function listThreads(classId: number): Promise<ThreadRow[]> {
  const rows = await sql`
    select t.id, t.student_name, t.teacher_unread, t.last_message_at,
      (select m.text from chat_messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last_text
    from chat_threads t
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

// A student may give one feedback per teacher per day (Israel time).
export async function hasFeedbackToday(userId: string, teacherId: string): Promise<boolean> {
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
  rating: number | null;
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
      select r.id, 'request' as kind, r.text, null::int as rating, r.author as shown_author, r.author_class,
             p.name as real_name, c.name as class_name, c.teacher_name, r.created_at
      from requests r join classes c on c.id = r.class_id left join profiles p on p.user_id = r.user_id
      union all
      select f.id, 'feedback' as kind, (case f.verdict when 'good' then 'טוב: ' when 'bad' then 'לא טוב: ' else '' end) || coalesce(f.comment, '') as text, f.rating, null as shown_author, f.author_class,
             p.name as real_name, c.name as class_name, c.teacher_name, f.created_at
      from feedback f join classes c on c.id = f.class_id left join profiles p on p.user_id = f.user_id
    ) x order by created_at desc limit 200`;
  return rows as ModeratedPost[];
}
