import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { ErrorBox, Loading, btn, input } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { listClasses } from "@/lib/classroom";
import { createClass } from "../actions";

// Class cards share one accent stripe.
const stripe = () => ({ borderTopColor: "#4f46e5", borderTopWidth: 5 });

// Dashboard (after sign-in): everyone sees the classes; only teachers can open a new one.
export default function Dashboard() {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <section className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold">הכיתות</h1>
        </section>

        <Suspense fallback={<Loading />}>
          <HomeContent />
        </Suspense>
      </main>
    </>
  );
}

async function HomeContent() {
  await connection();
  const me = await requireMe();

  let classes: Awaited<ReturnType<typeof listClasses>>;
  try {
    classes = await listClasses();
  } catch (e) {
    return <ErrorBox message={e instanceof Error ? e.message : String(e)} />;
  }
  const mine = classes.filter((c) => c.owner_id === me.id);

  return (
    <>
      {me.role === "moderator" && (
        <section className="flex flex-col gap-3 border border-ember/60 p-6">
          <h2 className="text-2xl font-bold">פאנל מודרטור</h2>
          <p className="text-muted">רואים מי באמת כתב כל בקשה ומשוב, גם כשהם אנונימיים.</p>
          <Link href="/moderator" className={`${btn} mt-1`}>
            לפאנל המודרטור ←
          </Link>
        </section>
      )}

      {me.role === "teacher" && (
        <>
          <section className="flex flex-col gap-4 border border-line p-6">
            <h2 className="text-2xl font-bold">פתיחת כיתה חדשה</h2>
            <form action={createClass} className="flex flex-col gap-3 sm:flex-row">
              <input name="name" required maxLength={80} placeholder="שם הכיתה, למשל: יא3 מתמטיקה" className={input} />
              <button className={btn}>פתיחה</button>
            </form>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold">הכיתות שלי</h2>
            {mine.length === 0 ? (
              <p className="text-muted">עדיין לא פתחתם כיתה.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {mine.map((c) => (
                  <li key={c.id}>
                    <Link href={`/c/${c.id}/teacher`} style={stripe()} className="block border border-line p-4 transition hover:-translate-y-0.5">
                      <p className="text-lg font-bold">{c.name}</p>
                      <p className="text-sm text-mint">לוח המורה ←</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold">{me.role === "teacher" ? "כל הכיתות" : "בחרו כיתה"}</h2>
        {classes.length === 0 ? (
          <p className="text-muted">עדיין אין כיתות. מורה צריך לפתוח כיתה.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {classes.map((c) => (
              <li key={c.id}>
                <Link href={`/c/${c.id}`} style={stripe()} className="block border border-line p-4 transition hover:-translate-y-0.5">
                  <p className="text-lg font-bold">{c.name}</p>
                  <p className="text-sm text-muted">{c.teacher_name}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
