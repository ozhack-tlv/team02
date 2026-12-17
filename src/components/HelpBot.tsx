"use client";

import Link from "next/link";
import { useState } from "react";
import { sendStudentMessage } from "@/app/actions";
import { btnSmall, input } from "@/components/ui";

type Msg = { from: "bot" | "me"; text: string };
type Step = "start" | "homework" | "done";

const NOT_UNDERSTOOD =
  /לא\s*הבנ|לא\s*מבי[נן]|לא\s*מצליח|מבולבל|קשה\s*לי|לא\s*ברור|תקוע/;
const YES = /^(כן|עשיתי|עשיתי\s*כן|כן\s*עשיתי|בטח|ברור)/;
const NO = /^(לא|לא\s*עשיתי|עוד\s*לא|טרם)/;

// A simple scripted helper (no AI service): tries to unblock the student before they bother the teacher.
export function HelpBot({ classId, chatOpen = false }: { classId: number; chatOpen?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: "bot",
      text: "היי! אני העוזר של הכיתה 🤖 לא הבנתם משהו בשיעור? כתבו לי, ואנסה לעזור לפני שפונים למורה.",
    },
  ]);
  const [step, setStep] = useState<Step>("start");
  const [value, setValue] = useState("");
  // What the student first said they didn't understand - goes to the teacher with the escalation.
  const [issue, setIssue] = useState("");

  function say(me: string | null, bot: Msg[], next: Step) {
    setMsgs((m) => [
      ...m,
      ...(me ? [{ from: "me" as const, text: me }] : []),
      ...bot,
    ]);
    setStep(next);
  }

  const sentToTeacher: Msg = {
    from: "bot",
    text: "העברתי את זה למורה ✅ הוא יראה את ההודעה בצ'אט הפרטי ויחזור אליכם. הצ'אט עם המורה נפתח עכשיו, ואפשר להוסיף לו שם פרטים 👉",
  };

  // The bot can't help: it writes to the teacher by itself, in the student's private chat.
  async function escalate(me: string | null, why: string, issueText: string) {
    const fd = new FormData();
    fd.set("classId", String(classId));
    fd.set("text", `🤖 הבוט העביר אליך: "${issueText || "לא הבנתי"}". ${why}`);
    const problem = await sendStudentMessage(fd);
    if (problem) return say(me, [{ from: "bot", text: problem }], "start");
    say(me, [sentToTeacher], "done");
  }

  function answerHomework(yes: boolean, label: string) {
    if (yes) {
      escalate(label, "התלמיד/ה עשו שיעורי בית ועדיין לא הבינו.", issue);
    } else {
      say(
        label,
        [
          {
            from: "bot",
            text: "אני ממליץ לעשות קודם את שיעורי הבית. תרגול הוא הדרך הכי טובה להבין, ולרוב דברים מתבהרים תוך כדי 💪 נסו, ואם אחרי זה עדיין לא ברור, חזרו אליי.",
          },
        ],
        "start",
      );
    }
  }

  function send(raw: string) {
    const t = raw.trim();
    if (!t) return;
    setValue("");
    if (step === "done") {
      return say(
        t,
        [
          {
            from: "bot",
            text: "ההודעה כבר אצל המורה 🙂 אפשר להמשיך איתו בצ'אט הפרטי.",
          },
        ],
        "done",
      );
    }
    if (step === "homework") {
      if (YES.test(t)) return answerHomework(true, t);
      if (NO.test(t)) return answerHomework(false, t);
      return say(
        t,
        [
          {
            from: "bot",
            text: "רק כדי לוודא: עשיתם את שיעורי הבית? (כן / לא)",
          },
        ],
        "homework",
      );
    }
    if (step === "start" && /עדיין.*(לא\s*הבנ|לא\s*ברור)|ניסיתי/.test(t)) {
      return escalate(t, "התלמיד/ה ניסו לבד ועדיין לא הבינו.", issue || t);
    }
    if (NOT_UNDERSTOOD.test(t)) {
      setIssue(t);
      return say(
        t,
        [
          {
            from: "bot",
            text: "אוקיי, קורה לכולם 🙂 שאלה אחת: עשיתם את שיעורי הבית?",
          },
        ],
        "homework",
      );
    }
    escalate(t, "הבוט לא הצליח לעזור בנושא הזה.", t);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="flex flex-1 flex-col gap-3 border border-line p-4">
        <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {msgs.map((m, i) => (
            <li
              key={i}
              className={`max-w-[85%] rounded-xl px-3 py-2 ${
                m.from === "bot"
                  ? "self-start bg-line/50"
                  : "self-end bg-mint text-ink"
              }`}
            >
              {m.text}
            </li>
          ))}
        </ul>

        {step === "homework" && (
          <div className="flex gap-2">
            <button
              type="button"
              className={btnSmall}
              onClick={() => answerHomework(true, "כן, עשיתי")}
            >
              כן, עשיתי
            </button>
            <button
              type="button"
              className={btnSmall}
              onClick={() => answerHomework(false, "לא עשיתי")}
            >
              לא עשיתי
            </button>
          </div>
        )}
        {step === "start" && msgs.length > 2 && (
          <button
            type="button"
            className={`${btnSmall} w-fit`}
            onClick={() => send("ניסיתי ועדיין לא הבנתי")}
          >
            ניסיתי ועדיין לא הבנתי
          </button>
        )}

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(value);
          }}
        >
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={200}
            placeholder="כתבו כאן, למשל: לא הבנתי"
            className={input}
          />
          <button className={btnSmall}>שליחה</button>
        </form>
      </div>

      <div className="flex flex-col items-center justify-center gap-2 border border-line p-4 text-center sm:w-44">
        <span className="text-3xl" aria-hidden>
          💬
        </span>
        <span className="font-bold">צ&apos;אט עם המורה</span>
        {step === "done" || chatOpen ? (
          <Link
            href={`/c/${classId}/chat`}
            className="bg-mint px-4 py-1.5 font-bold text-ink hover:opacity-90"
          >
            לפתוח
          </Link>
        ) : (
          <>
            <span
              aria-disabled="true"
              className="cursor-not-allowed bg-line px-4 py-1.5 font-bold text-dim"
            >
              לפתוח
            </span>
            <span className="text-xs text-dim">
              נפתח אחרי שהבוט מעביר את ההודעה למורה
            </span>
          </>
        )}
      </div>
    </div>
  );
}
