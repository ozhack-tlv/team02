import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { FeedbackForm } from "@/components/FeedbackForm";
import { PulseButtons } from "@/components/PulseButtons";
import { Loading, btn, btnSmall, input } from "@/components/ui";
import { PULSE_KINDS, getClass, listRequests, parseId } from "@/lib/classroom";
import { addRequest, meToo } from "@/app/actions";

// Student view of a class: understanding meter, requests board, lesson feedback.
export default function StudentPage(props: PageProps<"/c/[id]">) {
  return (
    <>
      <TopBar path="/class" />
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
  const classId = parseId((await params).id);
  const cls = classId ? await getClass(classId) : null;
  if (!cls) notFound();
  const requests = await listRequests(cls.id);

  return (
    <>
      <section className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-dim hover:text-mint">→ כל הכיתות</Link>
        <h1 className="text-4xl font-bold">{cls.name}</h1>
        <p className="text-muted">המורה: {cls.teacher_name}</p>
        <Link href={`/c/${cls.id}/chat`} className={`${btn} mt-2`}>
          💬 צ&apos;אט פרטי עם המורה
        </Link>
      </section>

      <section className="flex flex-col gap-4">
        <Label>LIVE</Label>
        <h2 className="text-2xl font-bold">איך אתם מרגישים עכשיו?</h2>
        <PulseButtons classId={cls.id} options={PULSE_KINDS} />
      </section>

      <section className="flex flex-col gap-4">
        <Label>REQUESTS</Label>
        <h2 className="text-2xl font-bold">מה הייתם רוצים מהמורה?</h2>
        <form action={addRequest} className="flex flex-col gap-3 border border-line p-4">
          <input type="hidden" name="classId" value={cls.id} />
          <textarea
            name="text"
            required
            maxLength={300}
            rows={2}
            placeholder="למשל: אפשר לפתוח חלון? / אפשר עוד דוגמה על הנושא של היום?"
            className={input}
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <input name="author" maxLength={80} placeholder="השם שלכם (ריק = אנונימי)" className={input} />
            <button className={btn}>שליחה</button>
          </div>
        </form>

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
                    <span className="text-sm text-dim"> · {r.author ?? "אנונימי"}</span>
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

      <section className="flex flex-col gap-4 border border-line p-6">
        <Label>FEEDBACK</Label>
        <h2 className="text-2xl font-bold">איך היה השיעור?</h2>
        <FeedbackForm classId={cls.id} />
      </section>
    </>
  );
}
