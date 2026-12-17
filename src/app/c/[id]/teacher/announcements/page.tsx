import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, btn, btnSmall, input } from "@/components/ui";
import { listAnnouncements } from "@/lib/classroom";
import { deleteAnnouncement, postAnnouncement } from "@/app/actions";

// Teacher writes a message that every student in the class sees on the class page.
export default function AnnouncementsPage(props: PageProps<"/c/[id]/teacher/announcements">) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <Announcements params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

const dateTime = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

async function Announcements({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const items = await listAnnouncements(cls.id);

  return (
    <>
      <TeacherHeader cls={cls} active="announcements" />
      <form action={postAnnouncement} className="flex flex-col gap-3">
        <input type="hidden" name="classId" value={cls.id} />
        <p className="text-muted">ההודעה תופיע לכל התלמידים בדף הכיתה.</p>
        <textarea name="text" required rows={3} maxLength={500} className={input} placeholder="למשל: מחר יש בוחן קצר על פרק 3" />
        <button className={btn}>פרסום לכיתה</button>
      </form>
      {items.length === 0 ? (
        <p className="text-muted">עדיין לא פרסמתם הודעות.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((a) => (
            <li key={a.id} className="flex items-start gap-3 border border-line p-4">
              <div className="flex-1">
                <p className="whitespace-pre-wrap">{a.text}</p>
                <p className="text-sm text-dim">
                  {dateTime.format(new Date(a.created_at))} · 👁 {a.views} {a.views === 1 ? "תלמיד ראה" : "תלמידים ראו"}
                </p>
              </div>
              <form action={deleteAnnouncement}>
                <input type="hidden" name="classId" value={cls.id} />
                <input type="hidden" name="id" value={a.id} />
                <button className={btnSmall}>מחיקה</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
