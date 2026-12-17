"use client";

import { useState, useTransition } from "react";
import { sendPulse } from "@/app/actions";
import type { PulseKind } from "@/lib/classroom";

const TONES: Record<string, string> = {
  got_it: "bg-indigo-50 text-indigo-800",
  lost: "bg-indigo-50 text-indigo-800",
  too_fast: "bg-indigo-50 text-indigo-800",
  want_practice: "bg-indigo-50 text-indigo-800",
};

type Option = { kind: PulseKind; label: string; emoji: string };

// Students tap how they feel right now. A short cooldown keeps one student from flooding the meter.
export function PulseButtons({ classId, options }: { classId: number; options: Option[] }) {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(false);

  function send(option: Option) {
    startTransition(async () => {
      await sendPulse(classId, option.kind);
      setSent(`${option.label} · ${new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" }).format(new Date())}`);
      setCooldown(true);
      setTimeout(() => setCooldown(false), 20_000);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((o) => (
          <button
            key={o.kind}
            onClick={() => send(o)}
            disabled={pending || cooldown}
            className={`flex flex-col items-center gap-1 border border-line p-4 text-lg font-bold transition hover:-translate-y-0.5 disabled:opacity-40 ${TONES[o.kind] ?? ""}`}
          >
            <span className="text-3xl" aria-hidden>
              {o.emoji}
            </span>
            {o.label}
          </button>
        ))}
      </div>
      <p className="h-6 text-sm text-mint" aria-live="polite">
        {sent && `נשלח: ${sent}. המורה רואה את זה (בלי שם).`}
      </p>
    </div>
  );
}
