import { ChatForm } from "@/components/ChatForm";
import { time } from "@/components/ui";
import type { MessageRow } from "@/lib/classroom";

// A chat conversation: message bubbles + a send box.
// `asTeacher` decides which side is "mine".
export function Chat({
  messages,
  asTeacher,
  otherName,
  action,
  hidden,
}: {
  messages: MessageRow[];
  asTeacher: boolean;
  otherName: string;
  action: (formData: FormData) => Promise<void | string | null>;
  hidden: Record<string, string | number>;
}) {
  return (
    <div className="flex flex-col gap-4 border border-line p-4">
      <ol className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
        {messages.length === 0 && <li className="text-center text-muted">עוד אין הודעות. כתבו את הראשונה 👇</li>}
        {messages.map((m) => {
          const mine = m.from_teacher === asTeacher;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-start" : "items-end"}`}>
              <div
                className={`max-w-[80%] px-4 py-2 leading-7 ${
                  mine ? "bg-mint text-ink" : "border border-line bg-line/40"
                }`}
              >
                {m.text}
              </div>
              <span className="px-1 text-xs text-dim">
                {mine ? "אני" : otherName} · <span dir="ltr">{time.format(new Date(m.created_at))}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <ChatForm action={action} hidden={hidden} />
    </div>
  );
}
