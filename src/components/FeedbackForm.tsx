"use client";

import { useState } from "react";
import { addFeedback } from "@/app/actions";
import { btn, input } from "@/components/ui";

// End-of-lesson feedback: 1–5 stars and an optional comment.
// Each student can send one feedback per teacher per day (also enforced in the database).
export function FeedbackForm({ classId, alreadySent }: { classId: number; alreadySent: boolean }) {
  const [rating, setRating] = useState(0);
  const [verdict, setVerdict] = useState<"good" | "bad" | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done || alreadySent) {
    return (
      <p className="text-lg text-mint">
        {done ? "תודה! המשוב נשלח למורה 🙏" : "כבר נתתם משוב למורה הזה היום. תודה! אפשר לתת משוב נוסף מחר 🙂"}
      </p>
    );
  }

  return (
    <form
      action={async (formData) => {
        const result = await addFeedback(formData);
        if (result.ok) setDone(true);
        else setError(result.message ?? "משהו השתבש");
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="classId" value={classId} />
      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="verdict" value={verdict ?? ""} />
      <p className="font-bold">האם השיעור היה טוב?</p>
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="האם השיעור היה טוב">
        {(
          [
            ["good", "👍 היה טוב"],
            ["bad", "👎 לא היה טוב"],
          ] as const
        ).map(([key, label]) => (
          <button
            type="button"
            key={key}
            role="radio"
            aria-checked={verdict === key}
            onClick={() => setVerdict(key)}
            className={`border px-4 py-3 text-lg transition ${
              verdict === key ? "border-mint bg-mint text-ink" : "border-line bg-white hover:border-mint"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="font-bold">דירוג</p>
      <div className="flex gap-1" dir="ltr" role="radiogroup" aria-label="דירוג">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => setRating(n)}
            aria-label={`${n} כוכבים`}
            aria-checked={rating === n}
            role="radio"
            className={`text-4xl transition ${n <= rating ? "text-mint" : "text-dim hover:text-muted"}`}
          >
            ★
          </button>
        ))}
      </div>
      <input name="authorClass" required maxLength={20} placeholder="הכיתה שלכם (חובה), למשל יא3" className={input} />
      <textarea
        name="comment"
        required
        maxLength={300}
        rows={3}
        placeholder={verdict === "bad" ? "למה לא היה טוב? מה אפשר לשפר?" : verdict === "good" ? "למה היה טוב? מה עזר לכם?" : "למה? (חובה)"}
        className={input}
      />
      <button disabled={!rating || !verdict} className={btn}>
        שליחת משוב
      </button>
      {error && <p className="text-ember" role="alert">{error}</p>}
      <p className="text-sm text-dim">אפשר לשלוח משוב אחד ביום לכל מורה. המשוב אנונימי למורה, אבל צריך לכתוב את הכיתה. מודרטור של בית הספר יכול לראות מי כתב, כדי למנוע בריונות.</p>
    </form>
  );
}
