import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Chat } from "@/components/Chat";
import { Loading } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { getClass, getThreadForUser, listMessages, parseId } from "@/lib/classroom";
import { sendStudentMessage } from "@/app/actions";

// Student's private chat with the teacher. Only this student (by cookie) and the teacher see it.
export default function StudentChatPage(props: PageProps<"/c/[id]/chat">) {
  return (
    <>
      <TopBar path="/chat" />
      <AutoRefresh seconds={4} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <StudentChat params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function StudentChat({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  const me = await requireMe();
  const thread = await getThreadForUser(cls.id, me.id);

  const header = (
    <section className="flex flex-col gap-2">
      <Link href={`/c/${cls.id}`} className="text-sm text-dim hover:text-mint">→ חזרה לדף הכיתה</Link>
      <Label>PRIVATE CHAT</Label>
      <h1 className="text-3xl font-bold">צ&apos;אט עם {cls.teacher_name}</h1>
      <p className="text-muted">השיחה פרטית: רק אתם והמורה רואים אותה.</p>
    </section>
  );

  const messages = thread ? await listMessages(thread.id) : [];
  return (
    <>
      {header}
      <p className="text-sm text-dim">מחוברים בתור {me.name}</p>
      <Chat
        messages={messages}
        asTeacher={false}
        otherName={cls.teacher_name}
        action={sendStudentMessage}
        hidden={{ classId: cls.id }}
      />
    </>
  );
}
