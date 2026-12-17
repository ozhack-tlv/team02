import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Loading, btnSmall, input, time } from "@/components/ui";
import {
  PULSE_KINDS,
  PULSE_WINDOW_MINUTES,
  listRequests,
  pulseCounts,
} from "@/lib/classroom";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { getTeacherCode } from "@/lib/auth";
import { replyRequest, resetPulse, toggleDone } from "@/app/actions";

// Teacher dashboard: live meter, requests with replies, links to feedback and chat.
export default function TeacherPage(props: PageProps<"/c/[id]/teacher">) {
  return (
    <>
      <TopBar path="/teacher" />
      <AutoRefresh seconds={5} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <TeacherView params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function TeacherView({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const [requests, counts, code] = await Promise.all([
    listRequests(cls.id),
    pulseCounts(cls.id),
    getTeacherCode(cls.id),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const open = requests.filter((r) => !r.done).length;

  return (
    <>
      <TeacherHeader cls={cls} active="board" />
      {code && (
        <p className="border border-mint/40 p-3 text-sm text-muted">
          קוד המורה של הכיתה: <bdi dir="ltr" className="font-mono text-lg font-bold text-mint">{code}</bdi> · שמרו אותו כדי להיכנס מכל מחשב
        </p>
      )}

      <section className="flex flex-col gap-4 border border-line p-6">
        <div className="flex items-center justify-between gap-3">
          <Label>LIVE METER</Label>
          <form action={resetPulse}>
            <input type="hidden" name="classId" value={cls.id} />
            <button className={btnSmall}>איפוס (נושא חדש)</button>
          </form>
        </div>
        <p className="text-sm text-muted">
          {total} לחיצות ב-{PULSE_WINDOW_MINUTES} הדקות האחרונות
        </p>
        <ul className="flex flex-col gap-3">
          {PULSE_KINDS.map((p) => {
            const n = counts[p.kind];
            const pct = total ? Math.round((n / total) * 100) : 0;
            return (
              <li key={p.kind} className="flex items-center gap-3">
                <span className="w-32 shrink-0">
                  {p.emoji} {p.label}
                </span>
                <div className="h-6 flex-1 bg-line">
                  <div
                    className={`h-full transition-all ${p.kind === "got_it" ? "bg-mint" : "bg-ember"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-end font-mono">{n}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <Label>REQUESTS</Label>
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
                      {" "}· {r.author ?? "אנונימי"} · {time.format(new Date(r.created_at))}
                    </span>
                  </p>
                  <span className="shrink-0 text-sm text-mint">🙋 {r.me_too}</span>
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

    </>
  );
}
