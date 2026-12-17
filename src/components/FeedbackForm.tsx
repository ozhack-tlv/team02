"use client";

import { useState } from "react";
import { addFeedback } from "@/app/actions";
import { btn, input } from "@/components/ui";

// End-of-lesson feedback: 1–5 stars and an optional comment. Anonymous.
export function FeedbackForm({ classId }: { classId: number }) {
  const [rating, setRating] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-lg text-mint">תודה! המשוב נשלח למורה 🙏</p>
        <button onClick={() => { setDone(false); setRating(0); }} className="w-fit text-sm text-dim hover:text-mint">
          לשלוח משוב נוסף
        </button>
      </div>
    );
  }

  return (
    <form
      action={async (formData) => {
        await addFeedback(formData);
        setDone(true);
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
      <textarea name="comment" maxLength={300} rows={2} placeholder="מה היה טוב? מה אפשר לשפר? (לא חובה)" className={input} />
      <button disabled={!rating} className={btn}>
        שליחת משוב
      </button>
    </form>
  );
}
