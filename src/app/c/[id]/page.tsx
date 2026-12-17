import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { AnnouncementList } from "@/components/AnnouncementList";
import { HelpBot } from "@/components/HelpBot";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PulseButtons } from "@/components/PulseButtons";
import { RequestForm } from "@/components/RequestForm";
import { Loading, authorLabel, btnSmall } from "@/components/ui";
import { ownsClass, requireMe } from "@/lib/auth";
import { PULSE_KINDS, feedbackLimitOn, getClass, getThreadForUser, hasFeedbackToday, needsFeedbackReminder, listAnnouncements, listRequests, parseId } from "@/lib/classroom";
import { meToo } from "@/app/actions";

// Student view of a class: understanding meter, requests board, lesson feedback.
export default function StudentPage(props: PageProps<"/c/[id]">) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <StudentView params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function StudentView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  await connection();
  const me = await requireMe();
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  // A teacher opening their own class goes to the teacher board, unless they asked for the preview.
  const preview = (await searchParams).preview === "1";
  const isOwner = await ownsClass(me, cls.id);
  if (isOwner && !preview) redirect(`/c/${cls.id}/teacher`);
  const canWrite = me.role === "student";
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
      {!canWrite && (
        <p className="flex flex-wrap items-center gap-2 border border-line bg-wash p-4 text-paper">
          <span aria-hidden>👁</span>
          <span className="flex-1">זו התצוגה של התלמידים. אפשר לראות הכול, אבל לא לשלוח מכאן.</span>
          {isOwner && (
            <Link href={`/c/${cls.id}/teacher`} className="font-semibold underline">
              ללוח הכיתה שלכם ←
            </Link>
          )}
        </p>
      )}

      <section className="flex flex-col gap-2">
        <Link href="/app" className="text-sm text-dim hover:text-mint">→ כל הכיתות</Link>
        <h1 className="text-2xl font-semibold tracking-tight">{cls.name}</h1>
        <p className="text-muted">המורה: {cls.teacher_name}</p>
      </section>

      {remind && (
        <a href="#feedback" className="flex items-center gap-3 border border-line bg-mark/40 p-4 text-paper">
          <span aria-hidden>⏰</span>
          <span className="flex-1">
            <b>תזכורת:</b> עברו שבועיים או יותר מאז שכתבתם למורה מה יעזור לכם להבין. נשמח לשמוע מכם!
          </span>
          <span className="underline">לטופס</span>
        </a>
      )}

      <AnnouncementList classId={cls.id} items={announcements} isStudent={me.role === "student"} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">איך אתם מרגישים שהלך השיעור?</h2>
        {canWrite ? (
          <PulseButtons classId={cls.id} options={PULSE_KINDS} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PULSE_KINDS.map((p) => (
              <p key={p.kind} className="flex flex-col items-center gap-1 border border-line p-3 text-sm text-dim">
                <span className="text-xl" aria-hidden>
                  {p.emoji}
                </span>
                {p.label}
              </p>
            ))}
          </div>
        )}
      </section>

      <section id="feedback" className="flex scroll-mt-4 flex-col gap-4">
        <h2 className="text-lg font-semibold">מה הייתם רוצים מהמורה?</h2>
        {canWrite ? (
          <>
            <HelpBot classId={cls.id} chatOpen={hasThread} />
            <FeedbackForm classId={cls.id} alreadySent={sentToday} limited={limited} defaultClass={me.className ?? undefined} />
          </>
        ) : (
          <p className="border border-line border-dashed p-4 text-muted">
            כאן התלמידים מדברים עם העוזר של הכיתה, בוחרים מה יעזור להם להבין וכותבים בקשה למורה.
          </p>
        )}

        <h2 className="mt-4 text-lg font-semibold">לוח הבקשות של הכיתה</h2>
        {canWrite && <RequestForm classId={cls.id} defaultClass={me.className ?? undefined} />}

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
                  {canWrite ? (
                    <form action={meToo}>
                      <input type="hidden" name="classId" value={cls.id} />
                      <input type="hidden" name="id" value={r.id} />
                      <button className={btnSmall}>🙋 גם אני ({r.me_too})</button>
                    </form>
                  ) : (
                    <span className="shrink-0 bg-mark px-2.5 py-0.5 text-sm font-semibold text-paper">
                      🙋 גם אני {r.me_too}
                    </span>
                  )}
                </div>
                {r.reply && (
                  <p className="border-s-2 border-ember ps-3 text-ember">
                    <span className="font-semibold">תשובת המורה:</span> {r.reply}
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
