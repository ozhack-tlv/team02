import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, time } from "@/components/ui";
import { feedbackSummary } from "@/lib/classroom";

// Lesson feedback — visible only to the teacher (behind the teacher code).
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
  const feedback = await feedbackSummary(cls.id);

  return (
    <>
      <TeacherHeader cls={cls} active="feedback" />
      <section className="flex flex-col gap-4 border border-line p-6">
        <Label>משוב</Label>
        <p className="text-2xl font-bold">
          {feedback.count ? (
            <>
              ממוצע <span className="text-mint">{feedback.average}</span> / 5{" "}
              <span className="text-base font-normal text-muted">({feedback.count} משובים)</span>
              <span className="mt-2 flex gap-4 text-base font-normal">
                <span className="text-mint">👍 היה טוב: {feedback.good}</span>
                <span className="text-ember">👎 לא היה טוב: {feedback.bad}</span>
              </span>
            </>
          ) : (
            "אין משובים עדיין"
          )}
        </p>
        <ul className="flex flex-col divide-y divide-line">
          {feedback.recent.map((f) => (
            <li key={f.id} className="flex gap-4 py-2">
              <span dir="ltr" className="shrink-0 text-mint">
                {"★".repeat(f.rating)}
                <span className="text-dim">{"★".repeat(5 - f.rating)}</span>
              </span>
              <span className="shrink-0">{f.verdict === "good" ? "👍" : f.verdict === "bad" ? "👎" : ""}</span>
              <span className="flex-1">
                {f.comment ?? <span className="text-dim">ללא הערה</span>}
                <span className="text-sm text-dim"> · אנונימי · {f.author_class ?? "?"}</span>
              </span>
              <span dir="ltr" className="shrink-0 text-sm text-dim">
                {time.format(new Date(f.created_at))}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-dim">המשובים אנונימיים. רק מורה הכיתה רואה את הדף הזה.</p>
    </>
  );
}
