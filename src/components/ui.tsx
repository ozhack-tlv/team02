// Small shared UI pieces for the classroom app.

export const btn =
  "w-fit shrink-0 border border-mint px-5 py-2 font-bold text-mint transition hover:bg-mint hover:text-ink disabled:opacity-40";
export const btnSmall =
  "shrink-0 border border-line px-3 py-1 text-sm text-muted transition hover:border-mint hover:text-mint";
export const input =
  "w-full border border-line bg-transparent px-3 py-2 text-paper placeholder:text-dim focus:border-mint focus:outline-none";

export function Loading() {
  return (
    <p className="font-mono text-dim">
      טוען<span className="cursor ms-1" aria-hidden />
    </p>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="border border-ember/50 p-4 font-mono text-sm text-ember">
      <span dir="ltr">[ERROR]</span> <bdi>{message}</bdi>
    </div>
  );
}

export const time = new Intl.DateTimeFormat("he-IL", {
  timeZone: "Asia/Jerusalem",
  hour: "2-digit",
  minute: "2-digit",
});

// Who wrote it, as everyone except the moderator sees it: a name, or "אנונימי · <class>".
export function authorLabel(author: string | null, authorClass: string | null): string {
  if (author) return authorClass ? `${author} · ${authorClass}` : author;
  return authorClass ? `אנונימי · ${authorClass}` : "אנונימי";
}
