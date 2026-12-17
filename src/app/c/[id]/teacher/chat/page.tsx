import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, time } from "@/components/ui";
import { listThreads } from "@/lib/classroom";

// Teacher's inbox: all private conversations with students, newest first.
export default function TeacherChatListPage(props: PageProps<"/c/[id]/teacher/chat">) {
  return (
    <>
      <TopBar path="/teacher/chat" />
      <AutoRefresh seconds={5} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <Inbox params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function Inbox({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const threads = await listThreads(cls.id);

  return (
    <>
      <TeacherHeader cls={cls} active="chat" />
      {threads.length === 0 ? (
        <p className="text-muted">עדיין אף תלמיד לא פתח שיחה. תלמידים מגיעים לצ&apos;אט מהכפתור בדף הכיתה.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {threads.map((t) => (
            <li key={t.id}>
              <Link href={`/c/${cls.id}/teacher/chat/${t.id}`} className="flex items-center gap-4 py-3 hover:bg-line/40">
                <span className="flex-1">
                  <span className="font-bold">{t.student_name}</span>
                  <span className="block truncate text-sm text-muted">{t.last_text ?? "שיחה חדשה"}</span>
                </span>
                {t.teacher_unread > 0 && (
                  <span className="bg-ember px-2 py-0.5 text-sm font-bold text-ink">{t.teacher_unread}</span>
                )}
                <span dir="ltr" className="font-mono text-sm text-dim">
                  {time.format(new Date(t.last_message_at))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
