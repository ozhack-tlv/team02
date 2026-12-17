"use client";

import { useRef, useState } from "react";
import { addRequest } from "@/app/actions";
import { btn, input } from "@/components/ui";

// New request. Leave the name empty to stay anonymous - but then the class is required.
export function RequestForm({ classId }: { classId: number }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const anonymous = name.trim() === "";

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        const result = await addRequest(formData);
        if (result.ok) {
          setError(null);
          setName("");
          formRef.current?.reset();
        } else {
          setError(result.message ?? "משהו השתבש");
        }
      }}
      className="flex flex-col gap-3 border border-line p-4"
    >
      <input type="hidden" name="classId" value={classId} />
      <textarea
        name="text"
        required
        maxLength={300}
        rows={2}
        placeholder="למשל: אפשר לפתוח חלון? / אפשר עוד דוגמה על הנושא של היום?"
        className={input}
      />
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
          maxLength={20}
          required={anonymous}
          placeholder={anonymous ? "הכיתה שלכם (חובה), למשל יא3" : "הכיתה שלכם (לא חובה)"}
          className={input}
        />
        <button className={btn}>שליחה</button>
      </div>
      {anonymous && (
        <p className="text-sm text-dim">
          בעילום שם המורה רואה רק &quot;אנונימי&quot; והכיתה שלכם. מודרטור של בית הספר יכול לראות מי כתב, כדי למנוע בריונות.
        </p>
      )}
      {error && <p className="text-ember" role="alert">{error}</p>}
    </form>
  );
}
