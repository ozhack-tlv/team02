"use client";

import { useState } from "react";
import { addRequest } from "@/app/actions";
import { btn, input } from "@/components/ui";

// A public request on the class board. Everyone in the class sees it and can press "גם אני",
// so the teacher knows how many want the same thing. An empty name posts it anonymously.
export function RequestForm({ classId, defaultClass }: { classId: number; defaultClass?: string }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  return (
    <form
      action={async (formData) => {
        setError(null);
        const body = String(formData.get("text") ?? "").trim();
        if (!body) return setError("כתבו את הבקשה");
        const r = await addRequest(formData);
        if (!r.ok) return setError(r.message ?? "משהו השתבש");
        setSent(true);
      }}
      className="flex flex-col gap-3 border border-line p-4"
    >
      <input type="hidden" name="classId" value={classId} />
      <label className="flex flex-col gap-2">
        <span className="font-bold">בקשה ללוח הכיתה</span>
        <span className="text-sm text-muted">
          הבקשה מופיעה לכל הכיתה, וכל מי שרוצה אותה גם יכול ללחוץ 🙋 גם אני.
        </span>
        <textarea
          name="text"
          maxLength={300}
          rows={2}
          required
          placeholder="למשל: אפשר לפתוח חלון? / אפשר עוד דוגמה על הנושא של היום?"
          className={input}
          onChange={() => sent && setSent(false)}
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

      <button className={`${btn} self-start`}>פרסום בלוח</button>
      {error && (
        <p className="text-ember" role="alert">
          {error}
        </p>
      )}
      {sent && !error && <p className="text-mint">הבקשה עלתה ללוח 🙌</p>}
      <p className="text-sm text-dim">
        {name.trim() === "" ? "בעילום שם רואים רק את הכיתה שלכם. " : ""}מודרטור של בית הספר יכול לראות מי כתב, כדי למנוע פגיעה.
      </p>
    </form>
  );
}
