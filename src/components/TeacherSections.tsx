import { PULSE_KINDS, feedbackSummary, listAnnouncements, listPulses, listRequests, reportedKeys, topNeedToday, type ClassRow } from "@/lib/classroom";
import { Label } from "@/components/Brand";
import { authorLabel, btn, btnSmall, input, time } from "@/components/ui";
import { NEEDS, NEED_LABELS } from "@/lib/needs";
import { deleteAnnouncement, postAnnouncement, replyRequest, reportPost, toggleDone } from "@/app/actions";

// Sections shared by the merged teacher pages (the board, and messages). Server components.

const dateTime = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

// Reply to today's top need, the needs chart and the "how did the lesson go" summary.
export async function NeedsOverview({ cls }: { cls: ClassRow }) {
  const [feedback, topToday, pulses] = await Promise.all([feedbackSummary(cls.id), topNeedToday(cls.id), listPulses(cls.id)]);
  const known = new Set<string>(NEEDS.map((n) => n.key));
  const counts = feedback.needCounts.filter((c) => known.has(c.need));
  const top = counts[0]?.count ?? 1;
  return (
    <>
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

      <section className="flex flex-col gap-3 border border-line p-6">
        <Label>אחרי השיעור</Label>
        <h2 className="text-xl font-bold">איך התלמידים הרגישו שהלך השיעור</h2>
        {pulses.length === 0 ? (
          <p className="text-muted">עדיין אין תשובות.</p>
        ) : (
          <>
            <ul className="flex flex-wrap gap-2">
              {PULSE_KINDS.map((k) => (
                <li key={k.kind} className="rounded-full bg-indigo-50 px-4 py-1.5 text-indigo-800">
                  {k.emoji} {k.label} <b>{pulses.filter((p) => p.kind === k.kind).length}</b>
                </li>
              ))}
            </ul>
            <details className="text-sm">
              <summary className="cursor-pointer text-mint">כל התשובות עם תאריך ושעה ({pulses.length})</summary>
              <ul className="mt-2 flex flex-col divide-y divide-line">
                {pulses.map((p, i) => {
                  const o = PULSE_KINDS.find((k) => k.kind === p.kind);
                  return (
                    <li key={i} className="flex items-center justify-between gap-3 py-1.5">
                      <span>
                        {o?.emoji} {o?.label ?? p.kind}
                      </span>
                      <span dir="ltr" className="text-dim">
                        {dateTime.format(new Date(p.created_at))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          </>
        )}
      </section>
    </>
  );
}

// Requests from students, with replies.
export async function RequestsSection({ cls }: { cls: ClassRow }) {
  const [requests, reported] = await Promise.all([listRequests(cls.id), reportedKeys(cls.id)]);
  const open = requests.filter((r) => !r.done).length;
  return (
      <section className="flex flex-col gap-4">
        <Label>בקשות</Label>
        <h2 className="text-2xl font-bold">בקשות מהתלמידים ({open} פתוחות)</h2>
        {requests.length === 0 ? (
          <p className="text-muted">אין בקשות עדיין.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((r) => (
              <li key={r.id} className={`flex flex-col gap-3 border border-line p-4 ${r.done ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="leading-7">
                    {r.text}
                    <span className="text-sm text-dim">
                      {" "}· {authorLabel(r.author, r.author_class)} · {time.format(new Date(r.created_at))}
                    </span>
                  </p>
                  <span className="shrink-0 text-sm text-mint">🙋 גם אני {r.me_too}</span>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <form action={replyRequest} className="flex flex-1 gap-2">
                    <input type="hidden" name="classId" value={cls.id} />
                    <input type="hidden" name="id" value={r.id} />
                    <input
                      name="reply"
                      defaultValue={r.reply ?? ""}
                      maxLength={300}
                      placeholder="תשובה לתלמידים..."
                      className={input}
                    />
                    <button className={btnSmall}>{r.reply ? "עדכון" : "תשובה"}</button>
                  </form>
                  {reported.has(`request:${r.id}`) ? (
                    <span className="self-center text-sm text-ember">⚠ דווח למודרטור</span>
                  ) : (
                    <form action={reportPost}>
                      <input type="hidden" name="classId" value={cls.id} />
                      <input type="hidden" name="kind" value="request" />
                      <input type="hidden" name="id" value={r.id} />
                      <button className={btnSmall}>דיווח</button>
                    </form>
                  )}
                  <form action={toggleDone}>
                    <input type="hidden" name="classId" value={cls.id} />
                    <input type="hidden" name="id" value={r.id} />
                    <button className={btnSmall}>{r.done ? "פתיחה מחדש" : "✓ טופל"}</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
  );
}

// The private notes students sent with their "what would help" answers.
export async function FeedbackMessages({ cls }: { cls: ClassRow }) {
  const [feedback, reported] = await Promise.all([feedbackSummary(cls.id), reportedKeys(cls.id)]);
  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">ההודעות מהכיתה ({feedback.count})</h2>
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
                <div className="flex items-center gap-3 text-sm text-dim">
                  <span>
                    מתלמיד/ה מכיתה {f.author_class ?? "?"} · <span dir="ltr">{time.format(new Date(f.created_at))}</span>
                  </span>
                  {reported.has(`feedback:${f.id}`) ? (
                    <span className="text-ember">⚠ דווח למודרטור</span>
                  ) : (
                    <form action={reportPost}>
                      <input type="hidden" name="classId" value={cls.id} />
                      <input type="hidden" name="kind" value="feedback" />
                      <input type="hidden" name="id" value={f.id} />
                      <button className={btnSmall}>דיווח למודרטור</button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-sm text-dim">ההודעות אנונימיות. רק מורה הכיתה רואה את הדף הזה.</p>
    </>
  );
}

// Write an announcement for the whole class, and see the ones already sent.
export async function AnnouncementsSection({ cls }: { cls: ClassRow }) {
  const items = await listAnnouncements(cls.id);
  return (
    <section className="flex flex-col gap-4">
      <Label>הודעה לכל הכיתה</Label>
      <form action={postAnnouncement} className="flex flex-col gap-3">
        <input type="hidden" name="classId" value={cls.id} />
        <p className="text-muted">ההודעה תופיע לכל התלמידים בדף הכיתה.</p>
        <textarea name="text" required rows={3} maxLength={500} className={input} placeholder="למשל: מחר יש בוחן קצר על פרק 3" />
        <button className={btn}>פרסום לכיתה</button>
      </form>
      {items.length === 0 ? (
        <p className="text-muted">עדיין לא פרסמתם הודעות.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((a) => (
            <li key={a.id} className="flex items-start gap-3 border border-line p-4">
              <div className="flex-1">
                <p className="whitespace-pre-wrap">{a.text}</p>
                <p className="text-sm text-dim">
                  {dateTime.format(new Date(a.created_at))} · 👁 {a.views} {a.views === 1 ? "תלמיד ראה" : "תלמידים ראו"}
                </p>
              </div>
              <form action={deleteAnnouncement}>
                <input type="hidden" name="classId" value={cls.id} />
                <input type="hidden" name="id" value={a.id} />
                <button className={btnSmall}>מחיקה</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
