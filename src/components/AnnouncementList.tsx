"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { markAnnouncementsSeen } from "@/app/actions";

type Item = { id: number; text: string; created_at: string; this_week: boolean };

const KEY = "dismissed_announcements";
const listeners = new Set<() => void>();

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

const dateTime = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

// Announcements for students: this week's, with "x" to hide one on this device (remembered in the
// browser) and a small history button for everything older. Students' views are counted.
export function AnnouncementList({ classId, items, isStudent }: { classId: number; items: Item[]; isStudent: boolean }) {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const dismissed: number[] = JSON.parse(raw);
  const [history, setHistory] = useState(false);

  const dismiss = useCallback((id: number) => {
    try {
      const next = [...(JSON.parse(read()) as number[]), id].slice(-200);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
  }, []);

  const visible = items.filter((a) => a.this_week && !dismissed.includes(a.id));
  const shown = history ? items : visible;
  const seenKey = shown.map((a) => a.id).join(",");

  useEffect(() => {
    if (isStudent && seenKey) void markAnnouncementsSeen(classId, seenKey.split(",").map(Number));
  }, [isStudent, classId, seenKey]);

  if (items.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-dim">{history ? "היסטוריית הודעות" : "הודעות מהמורה (השבוע)"}</p>
        <button type="button" onClick={() => setHistory((h) => !h)} className="text-sm text-dim hover:text-mint">
          {history ? "חזרה" : "🕘 היסטוריה"}
        </button>
      </div>
      {shown.length === 0 && <p className="text-muted">אין הודעות חדשות השבוע.</p>}
      {shown.map((a) => (
        <p key={a.id} className="flex items-start gap-3 whitespace-pre-wrap border border-line border-s-2 border-s-mint p-4">
          <span className="flex-1">
            📢 {a.text}
            {history && <span className="block text-sm text-dim">{dateTime.format(new Date(a.created_at))}</span>}
          </span>
          {!history && (
            <button
              type="button"
              onClick={() => dismiss(a.id)}
              aria-label="סגירת ההודעה"
              className="shrink-0 text-dim hover:text-mint"
            >
              ✕
            </button>
          )}
        </p>
      ))}
    </section>
  );
}
