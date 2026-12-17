"use client";

import { useState } from "react";
import { addFeedback } from "@/app/actions";
import { btn, input } from "@/components/ui";

// End-of-lesson feedback: 1–5 stars and an optional comment.
// Each student can send one feedback per teacher per day (also enforced in the database).
export function FeedbackForm({ classId, alreadySent }: { classId: number; alreadySent: boolean }) {
  const [rating, setRating] = useState(0);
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
      <textarea name="comment" maxLength={300} rows={2} placeholder="מה היה טוב? מה אפשר לשפר? (לא חובה)" className={input} />
      <button disabled={!rating} className={btn}>
        שליחת משוב
      </button>
      {error && <p className="text-ember" role="alert">{error}</p>}
      <p className="text-sm text-dim">אפשר לשלוח משוב אחד ביום לכל מורה. המשוב אנונימי למורה, אבל צריך לכתוב את הכיתה. מודרטור של בית הספר יכול לראות מי כתב, כדי למנוע בריונות.</p>
    </form>
  );
}
