import Link from "next/link";
import { notFound } from "next/navigation";
import { ownsClass, requireMe } from "@/lib/auth";
import { getClass, parseId, unreadTotal, type ClassRow } from "@/lib/classroom";

function NoAccess({ className }: { className: string }) {
  return (
    <section className="mx-auto flex w-full max-w-sm flex-col gap-3 border border-line p-6">
      <h1 className="text-2xl font-bold">אין גישה</h1>
      <p className="text-muted">הדף הזה מיועד למורה של הכיתה &quot;{className}&quot; בלבד.</p>
      <Link href="/app" className="text-mint underline">
        חזרה לדף הבית
      </Link>
    </section>
  );
}

// Every teacher page calls this first: only the teacher who owns the class gets in.
export async function teacherGate(
  params: Promise<{ id: string }>,
): Promise<{ cls: ClassRow; login?: undefined } | { cls?: undefined; login: React.ReactNode }> {
  const me = await requireMe();
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  if (!(await ownsClass(me, cls.id))) return { login: <NoAccess className={cls.name} /> };
  return { cls };
}

type Tab = "board" | "feedback" | "chat" | "announcements" | "notes";

// Header + tabs shared by the teacher pages.
export async function TeacherHeader({ cls, active }: { cls: ClassRow; active: Tab }) {
  const unread = await unreadTotal(cls.id);
  const base = `/c/${cls.id}/teacher`;
  const tabs: { key: Tab; href: string; label: string }[] = [
    { key: "board", href: base, label: "לוח השיעור" },
    { key: "feedback", href: `${base}/feedback`, label: "מה הכיתה צריכה" },
    { key: "chat", href: `${base}/chat`, label: unread ? `צ'אט (${unread} חדשות)` : "צ'אט" },
    { key: "announcements", href: `${base}/announcements`, label: "הודעות לכיתה" },
    { key: "notes", href: `${base}/notes`, label: "ההערות שלי" },
  ];
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Link href="/app" className="text-sm text-dim hover:text-mint">→ כל הכיתות</Link>
        <h1 className="text-4xl font-bold">{cls.name} · מורה</h1>
        <p className="text-muted">
          קישור לתלמידים:{" "}
          <Link href={`/c/${cls.id}`} className="text-mint underline">
            דף הכיתה
          </Link>{" "}
          · הדף מתעדכן לבד
        </p>
      </div>
      <nav className="flex gap-2 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`-mb-px border-b-2 px-4 py-2 ${
              t.key === active ? "border-mint font-bold text-mint" : "border-transparent text-muted hover:text-paper"
            } ${t.key === "chat" && unread ? "text-ember" : ""}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
