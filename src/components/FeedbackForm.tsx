"use client";

import { useState } from "react";
import { addFeedback, addRequest } from "@/app/actions";
import { btn, input } from "@/components/ui";
import { NEEDS } from "@/lib/needs";

// One form for "what would you like from the teacher?": pick what would help (private chart for the
// teacher) and/or write a request (shown on the class board). Empty name = anonymous (class required).
export function FeedbackForm({
  classId,
  alreadySent,
  limited,
  defaultClass,
}: {
  classId: number;
  alreadySent: boolean;
  limited: boolean;
  defaultClass?: string;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canPick = !(limited && alreadySent);

  if (done) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-lg text-mint">תודה! זה יעזור למורה להבין מה אתם צריכים 🙏</p>
        {!limited && (
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setPicked([]);
              setName("");
              setError(null);
            }}
            className="w-fit text-sm text-dim hover:text-mint"
          >
            לשלוח עוד הודעה
          </button>
        )}
      </div>
    );
  }

  function toggle(key: string) {
    setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  }

  return (
    <form
      action={async (formData) => {
        const text = String(formData.get("text") ?? "").trim();
        if (!picked.length && !text) return setError("בחרו לפחות דבר אחד שיעזור לכם, או כתבו בקשה");
        if (picked.length) {
          const fb = new FormData();
          fb.set("classId", String(classId));
          picked.forEach((k) => fb.append("need", k));
          fb.set("otherText", String(formData.get("otherText") ?? ""));
          fb.set("authorClass", String(formData.get("authorClass") ?? ""));
          const r = await addFeedback(fb);
          if (!r.ok) return setError(r.message ?? "משהו השתבש");
        }
        if (text) {
          const rq = new FormData();
          rq.set("classId", String(classId));
          rq.set("text", text);
          rq.set("author", String(formData.get("author") ?? ""));
          rq.set("authorClass", String(formData.get("authorClass") ?? ""));
          const r = await addRequest(rq);
          if (!r.ok) return setError(r.message ?? "משהו השתבש");
        }
        setDone(true);
      }}
      className="flex flex-col gap-4 border border-line p-4"
    >
      {canPick ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-bold">מה היה עוזר לכם להבין טוב יותר? (אפשר לבחור כמה)</legend>
          <div className="flex flex-wrap gap-2">
            {NEEDS.map((n) => {
              const on = picked.includes(n.key);
              return (
                <button
                  type="button"
                  key={n.key}
                  aria-pressed={on}
                  onClick={() => toggle(n.key)}
                  className={`border px-4 py-2 transition ${
                    on ? "border-mint bg-mint text-ink" : "border-line bg-white text-paper hover:border-mint"
                  }`}
                >
                  {n.emoji} {n.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <p className="text-muted">כבר בחרתם היום מה יעזור לכם. אפשר לשלוח עוד בקשה מחר 🙂</p>
      )}

      {picked.includes("other") && (
        <input name="otherText" required maxLength={150} placeholder="אחר: מה היה עוזר לכם?" className={input} />
      )}

      <label className="flex flex-col gap-2">
        <span className="font-bold">רוצים לבקש עוד משהו מהמורה? (לא חובה, תופיע בלוח הבקשות)</span>
        <textarea
          name="text"
          maxLength={300}
          rows={2}
          placeholder="למשל: אפשר לפתוח חלון? / אפשר עוד דוגמה על הנושא של היום?"
          className={input}
        />
      </label>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          name="author"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="השם שלכם (ריק = אנונימי)"
          className={input}
        />
        <input
          name="authorClass"
          defaultValue={defaultClass}
          required
          maxLength={20}
          placeholder="הכיתה שלכם, למשל י1"
          className={input}
        />
      </div>

      <button className={`${btn} self-start`}>שליחה למורה</button>
      {error && <p className="text-ember" role="alert">{error}</p>}
      <p className="text-sm text-dim">
        {name.trim() === "" ? "בעילום שם המורה רואה רק את הכיתה שלכם. " : ""}מודרטור של בית הספר יכול לראות מי כתב, כדי למנוע פגיעה.
      </p>
    </form>
  );
}
