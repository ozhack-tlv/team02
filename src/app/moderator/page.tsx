import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Label, TopBar } from "@/components/Brand";
import { Loading, authorLabel, dayTime, time } from "@/components/ui";
import { getModerator, requireMe } from "@/lib/auth";
import { listFlagged, listModeratedPosts, listOpenReports } from "@/lib/classroom";
import { actOnFlagged, resolveReport } from "@/app/actions";
import { btnSmall } from "@/components/ui";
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
        <h1 className="text-lg font-semibold">אין גישה</h1>
        <p className="text-muted">הדף הזה מיועד למודרטור של בית הספר בלבד.</p>
        <Link href="/" className="text-mint underline">
          חזרה לדף הבית
        </Link>
      </section>
    );
  }
  const [posts, reports, flagged] = await Promise.all([listModeratedPosts(), listOpenReports(), listFlagged()]);

  return (
    <>
      <section className="flex flex-col gap-2">
        <Label>מודרטור</Label>
        <h1 className="text-2xl font-semibold tracking-tight">פאנל מודרטור</h1>
        <p className="text-muted">
          כאן רואים מי באמת כתב כל בקשה והודעה למורה, גם כשהן נשלחו בעילום שם. השתמשו בזה רק כדי לטפל בבריונות והטרדה.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">הודעות שנחסמו אוטומטית ({flagged.length})</h2>
        {flagged.length === 0 ? (
          <p className="text-muted">אין הודעות שנחסמו. המסנן חוסם ליממה כל איום או ניסוח לא מכבד.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {flagged.map((f) => {
              const blocked = f.blocked_until ? new Date(f.blocked_until) : null;
              return (
                <li key={f.id} className="flex flex-col gap-2 border border-ember/60 p-4">
                  <p className="text-sm text-dim">
                    {f.kind === "threat" ? "איום" : "ניסוח לא מכבד"} · {f.class_name ?? "ללא כיתה"} ·{" "}
                    <span dir="ltr">{dayTime.format(new Date(f.created_at))}</span>
                  </p>
                  <p className="leading-7">{f.text}</p>
                  <p className="text-sm">
                    <span className="font-bold text-ember">מי כתב: {f.name ?? "לא ידוע"}</span>
                    {f.user_class ? ` · כיתה ${f.user_class}` : ""}
                    {" · "}
                    {blocked && blocked > new Date() ? (
                      <span className="text-muted">
                        חסום לכתיבה עד <span dir="ltr">{dayTime.format(blocked)}</span>
                      </span>
                    ) : (
                      <span className="text-muted">לא חסום כרגע</span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <form action={actOnFlagged}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="action" value="week" />
                      <button className={btnSmall}>לחסום לשבוע</button>
                    </form>
                    <form action={actOnFlagged}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="action" value="unblock" />
                      <button className={btnSmall}>לשחרר את החסימה</button>
                    </form>
                    <form action={actOnFlagged}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="action" value="close" />
                      <button className={btnSmall}>סגירה</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">דיווחים מהמורים ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-muted">אין דיווחים פתוחים.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 border border-ember/60 p-4">
                <p className="text-sm text-dim">
                  {r.kind === "request" ? "בקשה" : "מה יעזור להבין"} · {r.class_name} · דווח על ידי {r.reporter_name} ·{" "}
                  <span dir="ltr">{time.format(new Date(r.created_at))}</span>
                </p>
                {r.needs && r.needs.length > 0 && <p className="text-muted">{r.needs.map((n) => NEED_LABELS[n] ?? n).join(" · ")}</p>}
                <p className="leading-7">{r.text || <span className="text-dim">ללא טקסט (הודעה נמחקה?)</span>}</p>
                <p className="text-sm">
                  <span className="text-muted">מוצג לכולם: {authorLabel(r.shown_author, r.author_class)}</span>
                  {" · "}
                  <span className="font-bold text-ember">מי כתב באמת: {r.real_name ?? "לא ידוע"}</span>
                </p>
                <div className="flex gap-2">
                  <form action={resolveReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className={btnSmall}>סגירת הדיווח</button>
                  </form>
                  <form action={resolveReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="delete" value="1" />
                    <button className={btnSmall}>מחיקת ההודעה וסגירה</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2 className="text-lg font-semibold">כל ההודעות</h2>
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
