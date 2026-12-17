import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Chat } from "@/components/Chat";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading } from "@/components/ui";
import { getThread, listMessages, markThreadRead, parseId } from "@/lib/classroom";
import { sendTeacherMessage } from "@/app/actions";

// One private conversation, seen by the teacher.
export default function TeacherThreadPage(props: PageProps<"/c/[id]/teacher/chat/[threadId]">) {
  return (
    <>
      <TopBar path="/teacher/chat" />
      <AutoRefresh seconds={4} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <Thread params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function Thread({ params }: { params: Promise<{ id: string; threadId: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const threadId = parseId((await params).threadId);
  const thread = threadId ? await getThread(cls.id, threadId) : null;
  if (!thread) notFound();
  await markThreadRead(thread.id); // the teacher is looking at it now
  const messages = await listMessages(thread.id);

  return (
    <>
      <TeacherHeader cls={cls} active="chat" />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">שיחה עם {thread.student_name}</h2>
        <Link href={`/c/${cls.id}/teacher/chat`} className="text-sm text-dim hover:text-mint">
          → כל השיחות
        </Link>
      </div>
      <Chat
        messages={messages}
        asTeacher
        otherName={thread.student_name}
        action={sendTeacherMessage}
        hidden={{ classId: cls.id, threadId: thread.id }}
      />
    </>
  );
}
