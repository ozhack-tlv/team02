"use client";

import { useActionState, useState } from "react";
import { studentLogin, teacherLogin } from "@/app/auth/actions";
import { btn, input } from "@/components/ui";

export function StudentForm() {
  const [state, action, pending] = useActionState(studentLogin, { error: null, needClass: false });
  // Controlled fields keep what was typed after the action runs (forms reset otherwise).
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [cls, setCls] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} autoComplete="off" placeholder="השם שלכם" className={input} />
      <input name="code" value={code} onChange={(e) => setCode(e.target.value)} required dir="ltr" inputMode="numeric" autoComplete="off" placeholder="קוד תלמידים" className={`${input} text-start`} />
      {state.needClass && (
        <input name="class" value={cls} onChange={(e) => setCls(e.target.value)} required maxLength={20} autoComplete="off" autoFocus placeholder="הכיתה שלכם, למשל י1" className={input} />
      )}
      <button disabled={pending} className={btn}>
        {pending ? "נכנס..." : state.needClass ? "הרשמה וכניסה" : "כניסה"}
      </button>
      {state.error && <p className="text-ember" role="alert">{state.error}</p>}
    </form>
  );
}

// Teachers sign in here. The moderator signs in here too: pick "מודרטור" below.
export function TeacherForm() {
  const [error, action, pending] = useActionState(teacherLogin, null);
  const [as, setAs] = useState<"teacher" | "moderator">("teacher");
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="username" required dir="ltr" autoComplete="username" placeholder="שם משתמש" className={`${input} text-start`} />
      <input name="password" type="password" required dir="ltr" autoComplete="current-password" placeholder="סיסמה" className={`${input} text-start`} />

      <fieldset className="flex gap-5 text-muted">
        <legend className="sr-only">סוג משתמש</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="as" value="teacher" checked={as === "teacher"} onChange={() => setAs("teacher")} />
          מורה
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="as" value="moderator" checked={as === "moderator"} onChange={() => setAs("moderator")} />
          מודרטור
        </label>
      </fieldset>

      <button disabled={pending} className={btn}>
        {pending ? "נכנס..." : "כניסה"}
      </button>
      {error && <p className="text-ember" role="alert">{error}</p>}
    </form>
  );
}
