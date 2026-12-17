"use client";

import { useActionState } from "react";
import { teacherLogin } from "@/app/actions";
import { btn, input } from "@/components/ui";

export function TeacherLogin({ classId, className }: { classId: number; className: string }) {
  const [error, action, pending] = useActionState(teacherLogin, null);
  return (
    <section className="mx-auto flex w-full max-w-sm flex-col gap-4 border border-line p-6">
      <h1 className="text-2xl font-bold">כניסת מורה · {className}</h1>
      <p className="text-muted">הכניסו את קוד המורה בן 4 הספרות שקיבלתם כשפתחתם את הכיתה.</p>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="classId" value={classId} />
        <input
          name="code"
          required
          inputMode="numeric"
          maxLength={10}
          autoComplete="off"
          placeholder="קוד מורה"
          dir="ltr"
          className={`${input} text-center font-mono text-2xl tracking-[0.5em]`}
        />
        <button disabled={pending} className={btn}>
          כניסה
        </button>
        {error && <p className="text-ember">{error}</p>}
      </form>
    </section>
  );
}
