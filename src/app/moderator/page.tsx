import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Label, TopBar } from "@/components/Brand";
import { Loading, authorLabel, time } from "@/components/ui";
import { getModerator, requireMe } from "@/lib/auth";
import { listModeratedPosts } from "@/lib/classroom";
import { NEED_LABELS } from "@/lib/needs";

// Moderator page: every request and feedback, with the REAL author (even when posted anonymously).
// Only the moderator role can open it. Teachers cannot.
export default function ModeratorPage() {
  return (
    <>
      <TopBar />
      <AutoRefresh seconds={15} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <ModeratorView />
        </Suspense>
      </main>
    </>
  );
}

async function ModeratorView() {
  await connection();
  await requireMe();
  const mod = await getModerator();
  if (!mod) {
    return (
      <section className="mx-auto flex w-full max-w-sm flex-col gap-3 border border-line p-6">
        <h1 className="text-2xl font-bold">אין גישה</h1>
        <p className="text-muted">הדף הזה מיועד למודרטור של בית הספר בלבד.</p>
        <Link href="/" className="text-mint underline">
          חזרה לדף הבית
        </Link>
      </section>
    );
  }
  const posts = await listModeratedPosts();

  return (
    <>
      <section className="flex flex-col gap-2">
        <Label>מודרטור</Label>
        <h1 className="text-4xl font-bold">פאנל מודרטור</h1>
        <p className="text-muted">
          כאן רואים מי באמת כתב כל בקשה והודעה למורה, גם כשהן נשלחו בעילום שם. השתמשו בזה רק כדי לטפל בבריונות והטרדה.
        </p>
      </section>

      {posts.length === 0 ? (
        <p className="text-muted">אין עדיין בקשות או הודעות למורה.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((p) => {
            const anonymous = !p.shown_author;
            return (
              <li
                key={`${p.kind}-${p.id}`}
                className={`flex flex-col gap-2 border p-4 ${anonymous ? "border-ember/60" : "border-line"}`}
              >
                <p className="text-sm text-dim">
                  {p.kind === "request" ? "בקשה" : "מה יעזור להבין"} · {p.class_name} · המורה{" "}
                  {p.teacher_name} · <span dir="ltr">{time.format(new Date(p.created_at))}</span>
                </p>
                {p.needs && p.needs.length > 0 && (
                  <p className="text-muted">{p.needs.map((n) => NEED_LABELS[n] ?? n).join(" · ")}</p>
                )}
                {(p.text || !p.needs?.length) && (
                  <p className="leading-7">{p.text || <span className="text-dim">ללא טקסט</span>}</p>
                )}
                <p className="text-sm">
                  <span className="text-muted">מוצג לכולם: {authorLabel(p.shown_author, p.author_class)}</span>
                  {" · "}
                  <span className={anonymous ? "font-bold text-ember" : "text-mint"}>
                    מי כתב באמת: {p.real_name ?? "לא ידוע"}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
