import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, time } from "@/components/ui";
import { feedbackSummary, listAnnouncements, topNeedToday } from "@/lib/classroom";
import { btn, input } from "@/components/ui";
import { postAnnouncement } from "@/app/actions";
import { NEEDS, NEED_LABELS } from "@/lib/needs";

// What the class needs from the teacher to understand better - visible only to the class's teacher.
export default function FeedbackPage(props: PageProps<"/c/[id]/teacher/feedback">) {
  return (
    <>
      <TopBar />
      <AutoRefresh seconds={10} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <FeedbackView params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function FeedbackView({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const [feedback, topToday, sent] = await Promise.all([
    feedbackSummary(cls.id),
    topNeedToday(cls.id),
    listAnnouncements(cls.id, 5),
  ]);
  const known = new Set<string>(NEEDS.map((n) => n.key));
  const counts = feedback.needCounts.filter((c) => known.has(c.need));
  const top = counts[0]?.count ?? 1;

  return (
    <>
      <TeacherHeader cls={cls} active="feedback" />

      {topToday && NEED_LABELS[topToday.need] && (
        <section className="flex flex-col gap-3 border border-mint/40 p-6">
          <Label>תגובה לכיתה</Label>
          <p className="text-lg">
            היום הכי הרבה תלמידים ביקשו: <b>{NEED_LABELS[topToday.need]}</b> ({topToday.count})
          </p>
          <form action={postAnnouncement} className="flex flex-col gap-3">
            <input type="hidden" name="classId" value={cls.id} />
            <input type="hidden" name="need" value={topToday.need} />
            <textarea name="text" required rows={2} maxLength={400} className={input} placeholder="מה תעשו בעניין? ההודעה תופיע לכל הכיתה" />
            <button className={btn}>שליחה לכל הכיתה</button>
          </form>
        </section>
      )}

      {sent.length > 0 && (
        <section className="flex flex-col gap-3">
          <Label>ההודעות ששלחתם לכיתה</Label>
          <ul className="flex flex-col gap-2">
            {sent.map((a) => (
              <li key={a.id} className="border border-line p-3">
                <p className="whitespace-pre-wrap">📢 {a.text}</p>
                <p className="text-sm text-dim">
                  <span dir="ltr">{time.format(new Date(a.created_at))}</span> · 👁 {a.views} ראו
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4 border border-line p-6">
        <Label>מה יעזור לכיתה להבין</Label>
        {counts.length === 0 ? (
          <p className="text-muted">
            עדיין לא התקבלו הודעות. כשתלמידים יבחרו מה יעזור להם להבין טוב יותר, תראו כאן מה הכיתה צריכה.
          </p>
        ) : (
          <>
            <p className="text-muted">
              כך תוכלו לעזור לכיתה: כמה תלמידים ביקשו כל דבר, מהנפוץ ביותר.
            </p>
            <ul className="flex flex-col gap-3">
              {counts.map((c) => (
                <li key={c.need} className="flex items-center gap-3">
                  <span className="w-56 shrink-0">{NEED_LABELS[c.need]}</span>
                  <div className="h-5 flex-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-mint" style={{ width: `${(c.count / top) * 100}%` }} />
                  </div>
                  <span className="w-8 shrink-0 text-end font-bold">{c.count}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">ההודעות מהכיתה ({feedback.count})</h2>
        {feedback.recent.length === 0 ? (
          <p className="text-muted">אין הודעות עדיין.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {feedback.recent.map((f) => (
              <li key={f.id} className="flex flex-col gap-2 border border-line p-4">
                {f.needs.length > 0 && (
                  <p className="flex flex-wrap gap-2">
                    {f.needs.map((n) => (
                      <span key={n} className="rounded-full bg-ink px-3 py-1 text-sm text-mint">
                        {NEED_LABELS[n] ?? n}
                      </span>
                    ))}
                  </p>
                )}
                {f.comment && <p className="leading-7">{f.comment}</p>}
                <p className="text-sm text-dim">
                  מתלמיד/ה מכיתה {f.author_class ?? "?"} · <span dir="ltr">{time.format(new Date(f.created_at))}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-sm text-dim">ההודעות אנונימיות. רק מורה הכיתה רואה את הדף הזה.</p>
    </>
  );
}
