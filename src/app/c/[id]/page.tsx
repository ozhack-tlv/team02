import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AnnouncementList } from "@/components/AnnouncementList";
import { HelpBot } from "@/components/HelpBot";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PulseButtons } from "@/components/PulseButtons";
import { Loading, authorLabel, btnSmall } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { PULSE_KINDS, feedbackLimitOn, getClass, getThreadForUser, hasFeedbackToday, needsFeedbackReminder, listAnnouncements, listRequests, parseId } from "@/lib/classroom";
import { meToo } from "@/app/actions";

// Student view of a class: understanding meter, requests board, lesson feedback.
export default function StudentPage(props: PageProps<"/c/[id]">) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <StudentView params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function StudentView({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const me = await requireMe();
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  const [requests, sentToday, limited, announcements, remind, thread] = await Promise.all([
    listRequests(cls.id),
    hasFeedbackToday(me.id, cls.owner_id),
    feedbackLimitOn(),
    listAnnouncements(cls.id, 50),
    me.role === "student" ? needsFeedbackReminder(me.id, cls.id) : false,
    getThreadForUser(cls.id, me.id),
  ]);
  const hasThread = thread !== null;

  return (
    <>
      <section className="flex flex-col gap-2">
        <Link href="/app" className="text-sm text-dim hover:text-mint">→ כל הכיתות</Link>
        <h1 className="text-2xl font-semibold tracking-tight">{cls.name}</h1>
        <p className="text-muted">המורה: {cls.teacher_name}</p>
      </section>

      {remind && (
        <a href="#feedback" className="flex items-center gap-3 border border-ember/40 bg-white p-4 text-ember">
          <span aria-hidden>⏰</span>
          <span className="flex-1">
            <b>תזכורת:</b> עברו שבועיים או יותר מאז שכתבתם למורה מה יעזור לכם להבין. נשמח לשמוע מכם!
          </span>
          <span className="underline">לטופס</span>
        </a>
      )}

      <AnnouncementList classId={cls.id} items={announcements} isStudent={me.role === "student"} />

      <section className="flex flex-col gap-4">
        <Label>אחרי השיעור</Label>
        <h2 className="text-lg font-semibold">איך אתם מרגישים שהלך השיעור?</h2>
        <PulseButtons classId={cls.id} options={PULSE_KINDS} />
      </section>

      <section id="feedback" className="flex scroll-mt-4 flex-col gap-4">
        <Label>בקשות</Label>
        <h2 className="text-lg font-semibold">מה הייתם רוצים מהמורה?</h2>
        <HelpBot classId={cls.id} chatOpen={hasThread} />
        <FeedbackForm classId={cls.id} alreadySent={sentToday} limited={limited} defaultClass={me.className ?? undefined} />

        {requests.length === 0 ? (
          <p className="text-muted">אין עדיין בקשות. תהיו הראשונים!</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((r) => (
              <li key={r.id} className={`flex flex-col gap-2 border border-line p-4 ${r.done ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="leading-7">
                    {r.done && <span className="text-mint">✓ טופל · </span>}
                    {r.text}
                    <span className="text-sm text-dim"> · {authorLabel(r.author, r.author_class)}</span>
                  </p>
                  <form action={meToo}>
                    <input type="hidden" name="classId" value={cls.id} />
                    <input type="hidden" name="id" value={r.id} />
                    <button className={btnSmall}>🙋 גם אני ({r.me_too})</button>
                  </form>
                </div>
                {r.reply && (
                  <p className="border-s-2 border-mint ps-3 text-muted">
                    <span className="font-bold text-mint">תשובת המורה:</span> {r.reply}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

    </>
  );
}
