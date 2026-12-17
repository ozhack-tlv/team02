import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Chat } from "@/components/Chat";
import { Loading } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { getClass, getThreadForUser, hasAnyThread, listMessages, parseId } from "@/lib/classroom";
import { sendStudentMessage } from "@/app/actions";

// Student's private chat with the teacher. Only this student (by cookie) and the teacher see it.
export default function StudentChatPage(props: PageProps<"/c/[id]/chat">) {
  return (
    <>
      <TopBar />
      <AutoRefresh seconds={4} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <StudentChat params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function StudentChat({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ anon?: string | string[] }>;
}) {
  await connection();
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  const me = await requireMe();
  const choice = (await searchParams).anon;
  const picked = choice === "1" || choice === "0";
  const anonymous = choice === "1";

  const header = (
    <section className="flex flex-col gap-2">
      <Link href={`/c/${cls.id}`} className="text-sm text-dim hover:text-mint">→ חזרה לדף הכיתה</Link>
      <Label>הודעה אישית</Label>
      <h1 className="text-3xl font-bold">הודעה אישית ל{cls.teacher_name}</h1>
      <p className="text-muted">השיחה פרטית: רק אתם והמורה רואים אותה.</p>
    </section>
  );

  // Nothing was passed to the teacher yet, so there is nothing to write here.
  if (!(await hasAnyThread(cls.id, me.id))) {
    return (
      <>
        {header}
        <p className="border border-line p-4 text-muted">
          ההודעה האישית למורה נפתחת אחרי שהעוזר של הכיתה מעביר את ההודעה שלכם. חזרו לדף הכיתה, כתבו לעוזר מה לא הבנתם,
          והוא יפתח לכם אותה.
        </p>
        <Link href={`/c/${cls.id}#feedback`} className="w-fit bg-mint px-4 py-2 font-bold text-ink hover:opacity-90">
          לדבר עם העוזר של הכיתה
        </Link>
      </>
    );
  }

  // First the student chooses how the teacher will see them.
  if (!picked) {
    return (
      <>
        {header}
        <section className="flex flex-col gap-3 border border-line p-4">
          <h2 className="font-bold">איך לשלוח את ההודעה?</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/c/${cls.id}/chat?anon=0`}
              className="flex flex-1 flex-col gap-1 border border-line p-4 hover:border-mint"
            >
              <span className="text-2xl" aria-hidden>🙋</span>
              <span className="font-bold">בשם שלי</span>
              <span className="text-sm text-muted">המורה רואה שזה {me.name} ויכול לענות לכם אישית.</span>
            </Link>
            <Link
              href={`/c/${cls.id}/chat?anon=1`}
              className="flex flex-1 flex-col gap-1 border border-line p-4 hover:border-mint"
            >
              <span className="text-2xl" aria-hidden>🕶️</span>
              <span className="font-bold">בעילום שם</span>
              <span className="text-sm text-muted">
                המורה רואה רק {me.className ? `"תלמיד/ה אנונימי/ת · ${me.className}"` : "שזה תלמיד/ה אנונימי/ת"}.
              </span>
            </Link>
          </div>
          <p className="text-sm text-dim">
            שתי השיחות נפרדות. מודרטור של בית הספר יכול לראות מי כתב גם בעילום שם, כדי למנוע פגיעה.
          </p>
        </section>
      </>
    );
  }

  const thread = await getThreadForUser(cls.id, me.id, anonymous);
  const messages = thread ? await listMessages(thread.id) : [];
  return (
    <>
      {header}
      <p className="flex flex-wrap items-center gap-2 text-sm text-dim">
        <span>
          {anonymous
            ? `המורה רואה: תלמיד/ה אנונימי/ת${me.className ? ` · ${me.className}` : ""}`
            : `המורה רואה את השם שלכם: ${me.name}`}
        </span>
        <Link href={`/c/${cls.id}/chat`} className="underline hover:text-mint">
          החלפה
        </Link>
      </p>
      <Chat
        messages={messages}
        asTeacher={false}
        otherName={cls.teacher_name}
        action={sendStudentMessage}
        hidden={{ classId: cls.id, anon: anonymous ? "1" : "0" }}
      />
    </>
  );
}
