import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, btn, input } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { getNotes } from "@/lib/classroom";
import { saveNotes } from "@/app/actions";

// Personal notes: only the teacher who wrote them can see them.
export default function NotesPage(props: PageProps<"/c/[id]/teacher/notes">) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <Notes params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function Notes({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const me = await requireMe();
  const body = await getNotes(cls.id, me.id);

  return (
    <>
      <TeacherHeader cls={cls} active="notes" />
      <form action={saveNotes} className="flex flex-col gap-3">
        <input type="hidden" name="classId" value={cls.id} />
        <p className="text-muted">הערות אישיות על הכיתה. רק אתם רואים אותן, התלמידים לא.</p>
        <textarea name="body" defaultValue={body} rows={14} maxLength={10000} className={input} placeholder="רעיונות, מה ללמד בשיעור הבא, תזכורות..." />
        <button className={btn}>שמירה</button>
      </form>
    </>
  );
}
