import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { btn } from "@/components/ui";
import { getMe } from "@/lib/auth";

// Public landing page: what the site is, and two ways in (student / teacher).
const FEATURES = [
  { title: "בקשות לכיתה", text: "מבקשים מה שצריך, גם בעילום שם. המורה רואה ועונה, ואחרים יכולים ללחוץ ״גם אני״." },
  { title: "מד הבנה חי", text: "בזמן השיעור לוחצים ״הבנתי״, ״לא הבנתי״ או ״מהר מדי״. המורה רואה את התמונה של הכיתה." },
  { title: "מה יעזור לנו להבין", text: "בוחרים מה היה עוזר להבין טוב יותר, למשל עוד דוגמאות או הסבר איטי יותר. המורה רואה מה הכיתה צריכה." },
  { title: "צ׳אט פרטי", text: "שיחה ישירה בין תלמיד למורה, שאף אחד אחר לא רואה." },
];

export default function Landing() {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <section className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">קול הכיתה</h1>
          <p className="max-w-2xl text-muted">
            מורים ותלמידים, סוף סוף מדברים. תלמידים אומרים מה הם צריכים, המורה מבין מה קורה בכיתה ועונה,
            והשיעורים נעימים יותר לכולם.
          </p>
        </section>

        <Suspense fallback={<div className="h-48" />}>
          <Entry />
        </Suspense>

        <section className="flex flex-col gap-4">
          <Label>מה יש באתר</Label>
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-6">
                <h3 className="w-48 shrink-0 font-semibold">{f.title}</h3>
                <p className="text-muted">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

// Two entry cards, or "continue" if the visitor is already signed in.
async function Entry() {
  await connection();
  const me = await getMe();

  if (me) {
    return (
      <section className="flex flex-col gap-4 border border-mint/50 p-6">
        <p className="text-xl">
          שלום <span className="font-bold text-mint">{me.name}</span> 👋
        </p>
        <Link href={me.role === "moderator" ? "/moderator" : "/app"} className={btn}>
          {me.role === "moderator" ? "לפאנל המודרטור ←" : "להמשיך לכיתות ←"}
        </Link>
      </section>
    );
  }

  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <Link
        href="/auth/student"
        className="group flex flex-col gap-2 border border-line p-5 transition hover:border-mint"
      >
        <h2 className="text-lg font-semibold">כניסת תלמיד/ה</h2>
        <p className="text-muted">נכנסים עם השם שלכם וקוד התלמידים.</p>
        <span className="mt-auto text-sm font-semibold text-mint">כניסה ←</span>
      </Link>
      <Link
        href="/auth/teacher"
        className="group flex flex-col gap-2 border border-line p-5 transition hover:border-mint"
      >
        <h2 className="text-lg font-semibold">כניסת מורה</h2>
        <p className="text-muted">נכנסים עם חשבון שקיבלתם מהצוות.</p>
        <span className="mt-auto text-sm font-semibold text-mint">כניסה ←</span>
      </Link>
    </section>
  );
}
