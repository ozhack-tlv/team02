"use client";

import { useActionState } from "react";
import { btn, input } from "@/components/ui";

// The send box of a chat. The action may return a message (for example "blocked for a minute").
export function ChatForm({
  action,
  hidden,
}: {
  action: (formData: FormData) => Promise<void | string | null>;
  hidden: Record<string, string | number>;
}) {
  const [notice, run, pending] = useActionState(async (_prev: string | null, fd: FormData) => (await action(fd)) ?? null, null);
  return (
    <form action={run} className="flex flex-col gap-2">
      <div className="flex gap-2">
        {Object.entries(hidden).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <input name="text" required maxLength={500} autoComplete="off" placeholder="כתבו הודעה..." className={input} />
        <button disabled={pending} className={btn}>
          שליחה
        </button>
      </div>
      {notice && <p className="text-ember" role="alert">{notice}</p>}
    </form>
  );
}
