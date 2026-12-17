import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Label, TopBar } from "@/components/Brand";
import { btn } from "@/components/ui";
import { getMe } from "@/lib/auth";

// Public landing page: what the site is, and two ways in (student / teacher).
const FEATURES = [
  { icon: "🙋", title: "בקשות לכיתה", text: "מבקשים מה שצריך, גם בעילום שם. המורה רואה ועונה, ואחרים יכולים ללחוץ ״גם אני״." },
  { icon: "🚦", title: "מד הבנה חי", text: "בזמן השיעור לוחצים ״הבנתי״, ״לא הבנתי״ או ״מהר מדי״. המורה רואה את התמונה של הכיתה." },
  { icon: "💡", title: "מה יעזור לנו להבין", text: "בוחרים מה היה עוזר להבין טוב יותר, למשל עוד דוגמאות או הסבר איטי יותר. המורה רואה מה הכיתה צריכה." },
  { icon: "💬", title: "צ׳אט פרטי", text: "שיחה ישירה בין תלמיד למורה, שאף אחד אחר לא רואה." },
];

export default function Landing() {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-14 px-6 py-14">
        <section className="flex max-w-[52ch] flex-col gap-4">
          <h1 className="text-5xl/[3.5rem] text-paper sm:text-6xl/[4.375rem]">קול הכיתה</h1>
          <p className="text-lg/[1.75rem] text-muted">
            מורים ותלמידים, סוף סוף מדברים. תלמידים אומרים מה הם צריכים, המורה מבין מה קורה בכיתה ועונה,
            והשיעורים נעימים יותר לכולם.
          </p>
        </section>

        <Suspense fallback={<div className="h-48" />}>
          <Entry />
        </Suspense>

        <section className="flex flex-col gap-5">
          <Label>מה יש באתר</Label>
          <ul className="flex flex-col">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex gap-4 border-b border-line py-4 last:border-b-0">
                <span className="w-7 shrink-0 text-2xl" aria-hidden>
                  {f.icon}
                </span>
                <span className="flex flex-col gap-1">
                  <h3 className="text-base">{f.title}</h3>
                  <p className="max-w-[60ch] text-muted">{f.text}</p>
                </span>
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
      <section className="flex flex-col gap-4 border border-line p-6">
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
        className="group flex flex-col gap-3 border border-line p-6 transition hover:border-ember"
      >
        <p className="text-4xl" aria-hidden>
          🎒
        </p>
        <h2 className="text-2xl font-bold">כניסת תלמיד/ה</h2>
        <p className="text-muted">נכנסים עם השם שלכם וקוד התלמידים.</p>
        <span className="mt-auto font-bold text-mint transition group-hover:translate-x-[-4px]">כניסה ←</span>
      </Link>
      <Link
        href="/auth/teacher"
        className="group flex flex-col gap-3 border border-line p-6 transition hover:border-ember"
      >
        <p className="text-4xl" aria-hidden>
          🧑‍🏫
        </p>
        <h2 className="text-2xl font-bold">כניסת מורה</h2>
        <p className="text-muted">נכנסים עם חשבון שקיבלתם מהצוות.</p>
        <span className="mt-auto font-bold text-mint transition group-hover:translate-x-[-4px]">כניסה ←</span>
      </Link>
    </section>
  );
}
