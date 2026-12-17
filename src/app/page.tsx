import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { ErrorBox, Loading, btn, input } from "@/components/ui";
import { listClasses } from "@/lib/classroom";
import { createClass } from "./actions";

// Home: students pick their class, teachers open a new one.
export default function Home() {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <section className="flex flex-col gap-3">
          <Label>CLASS VOICE</Label>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
            מורים ותלמידים, סוף סוף מדברים
          </h1>
          <p className="text-lg text-muted">
            תלמידים מבקשים מה שהם צריכים, מסמנים בזמן השיעור אם הם מבינים, ונותנים משוב בסוף.
            המורה רואה הכל במקום אחד ועונה.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">אני תלמיד/ה: בחרו כיתה</h2>
          <Suspense fallback={<Loading />}>
            <ClassList />
          </Suspense>
        </section>

        <section className="flex flex-col gap-4 border border-line p-6">
          <h2 className="text-2xl font-bold">אני מורה: פתיחת כיתה חדשה</h2>
          <form action={createClass} className="flex flex-col gap-3 sm:flex-row">
            <input name="name" required maxLength={80} placeholder="שם הכיתה, למשל: יא3 מתמטיקה" className={input} />
            <input name="teacher" required maxLength={80} placeholder="שם המורה" className={input} />
            <button className={btn}>פתיחה</button>
          </form>
        </section>
      </main>
    </>
  );
}

async function ClassList() {
  await connection();
  let classes: Awaited<ReturnType<typeof listClasses>>;
  try {
    classes = await listClasses();
  } catch (e) {
    return <ErrorBox message={e instanceof Error ? e.message : String(e)} />;
  }
  if (!classes.length) {
    return <p className="text-muted">עדיין אין כיתות. מורה צריך לפתוח כיתה למטה.</p>;
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {classes.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 border border-line p-4">
          <Link href={`/c/${c.id}`} className="flex-1">
            <p className="text-lg font-bold">{c.name}</p>
            <p className="text-sm text-muted">{c.teacher_name}</p>
          </Link>
          <Link href={`/c/${c.id}/teacher`} className="text-sm text-dim hover:text-mint">
            למורה ←
          </Link>
        </li>
      ))}
    </ul>
  );
}
