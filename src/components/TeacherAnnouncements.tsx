"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { deleteAnnouncement } from "@/app/actions";
import { btnSmall } from "@/components/ui";

type Item = { id: number; text: string; created_at: string; views: number };

const KEY = "teacher_hidden_announcements";
const dateTime = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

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

function write(ids: number[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {}
  listeners.forEach((l) => l());
}

// The announcements this teacher sent. "הסתרה" hides one from this teacher's own view
// (kept in their browser); the students still see it. "מחיקה" removes it for everyone.
export function TeacherAnnouncements({ classId, items }: { classId: number; items: Item[] }) {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const hidden: number[] = JSON.parse(raw);
  const [showHidden, setShowHidden] = useState(false);

  const hide = useCallback((id: number) => {
    write([...(JSON.parse(read()) as number[]), id].slice(-200));
  }, []);

  const showAll = useCallback(() => {
    setShowHidden(false);
    write([]);
  }, []);

  if (items.length === 0) return <p className="text-muted">עדיין לא פרסמתם הודעות.</p>;

  const hiddenCount = items.filter((a) => hidden.includes(a.id)).length;
  const shown = showHidden ? items : items.filter((a) => !hidden.includes(a.id));

  return (
    <div className="flex flex-col gap-3">
      {hiddenCount > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <span className="text-dim">{hiddenCount} הודעות מוסתרות אצלכם</span>
          <button type="button" onClick={() => setShowHidden((v) => !v)} className="font-semibold text-mint">
            {showHidden ? "להסתיר שוב" : "להציג אותן"}
          </button>
          <button type="button" onClick={showAll} className="text-dim hover:text-mint">
            לבטל את כל ההסתרות
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <p className="text-muted">כל ההודעות מוסתרות אצלכם. התלמידים עדיין רואים אותן.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((a) => {
            const isHidden = hidden.includes(a.id);
            return (
              <li
                key={a.id}
                className={`flex items-start gap-3 border border-line p-4 ${isHidden ? "opacity-50" : ""}`}
              >
                <div className="flex-1">
                  <p className="whitespace-pre-wrap">{a.text}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-dim">
                    <span>{dateTime.format(new Date(a.created_at))}</span>
                    <span className="bg-wash px-2 py-0.5 text-mint">
                      👁 {a.views} {a.views === 1 ? "תלמיד ראה" : "תלמידים ראו"}
                    </span>
                    {isHidden && <span className="text-ember">מוסתר אצלכם</span>}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  {!isHidden && (
                    <button type="button" onClick={() => hide(a.id)} className={btnSmall}>
                      הסתרה
                    </button>
                  )}
                  <form action={deleteAnnouncement}>
                    <input type="hidden" name="classId" value={classId} />
                    <input type="hidden" name="id" value={a.id} />
                    <button className={btnSmall}>מחיקה</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
