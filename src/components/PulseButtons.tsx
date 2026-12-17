"use client";

import { useState, useTransition } from "react";
import { sendPulse } from "@/app/actions";
import type { PulseKind } from "@/lib/classroom";

// Highlighter colours, swiped across the bottom of each answer.
const HIGHLIGHT: Record<string, string> = {
  got_it: "#c9f2c7",
  lost: "#ffe89a",
  too_fast: "#cde4ff",
  want_practice: "#ffd1dc",
};

function swipe(kind: string) {
  const color = HIGHLIGHT[kind] ?? "#ffe89a";
  return { backgroundImage: `linear-gradient(to top, ${color} 0 0.9rem, transparent 0.9rem)` };
}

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
            style={swipe(o.kind)}
            className="flex flex-col items-center gap-1 border border-line p-3 text-sm font-semibold transition hover:border-mint disabled:opacity-40"
          >
            <span className="text-xl" aria-hidden>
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
