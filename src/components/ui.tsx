// Small shared UI pieces for the classroom app.

export const btn =
  "w-fit shrink-0 bg-mint px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-125 disabled:opacity-40";
export const btnSmall =
  "shrink-0 border border-line px-3 py-1 text-sm text-muted transition hover:border-mint hover:text-mint";
export const input =
  "w-full border border-line px-3 py-2 text-paper placeholder:text-dim focus:border-mint";

export function Loading() {
  return <p className="text-dim">טוען...</p>;
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="border border-ember/50 p-4 text-sm text-ember">
      <span className="font-bold">שגיאה:</span> <bdi>{message}</bdi>
    </div>
  );
}

export const time = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  hour: "2-digit",
  minute: "2-digit",
});

// Day and time, for things that can fall on another day (a block that lasts 24 hours).
export const dayTime = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// Who wrote it, as everyone except the moderator sees it: a name, or "אנונימי · <class>".
export function authorLabel(author: string | null, authorClass: string | null): string {
  if (author) return authorClass ? `${author} · ${authorClass}` : author;
  return authorClass ? `אנונימי · ${authorClass}` : "אנונימי";
}
