import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { Loading, btn, input } from "@/components/ui";
import { requireMe } from "@/lib/auth";
import { MONTH_RE, currentMonth, getNotes, listNoteMonths } from "@/lib/classroom";
import { saveNotes } from "@/app/actions";

// Personal notes, one per class and month: only the teacher who wrote them can see them.
export default function NotesPage(props: PageProps<"/c/[id]/teacher/notes">) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <Notes params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}

const monthName = (m: string) =>
  new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

function shift(m: string, by: number): string {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

async function Notes({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;
  const me = await requireMe();
  const raw = (await searchParams).month;
  const now = currentMonth();
  const month = typeof raw === "string" && MONTH_RE.test(raw) ? raw : now;
  const [body, months] = await Promise.all([getNotes(cls.id, me.id, month), listNoteMonths(cls.id, me.id)]);
  const base = `/c/${cls.id}/teacher/notes`;

  return (
    <>
      <TeacherHeader cls={cls} active="notes" />
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Link href={`${base}?month=${shift(month, -1)}`} className="text-mint hover:underline">
            → חודש קודם
          </Link>
          <h2 className="text-lg font-semibold">
            {cls.name} · {monthName(month)}
          </h2>
          {month < now ? (
            <Link href={`${base}?month=${shift(month, 1)}`} className="text-mint hover:underline">
              חודש הבא ←
            </Link>
          ) : (
            <span />
          )}
        </div>
        <form action={saveNotes} className="flex flex-col gap-3">
          <input type="hidden" name="classId" value={cls.id} />
          <input type="hidden" name="month" value={month} />
          <p className="text-muted">הערות אישיות על הכיתה, לכל חודש בנפרד. רק אתם רואים אותן, התלמידים לא.</p>
          <textarea
            key={month}
            name="body"
            defaultValue={body}
            rows={12}
            maxLength={10000}
            className={`${input} leading-[1.75rem]`}
            placeholder="רעיונות, מה ללמד בשיעור הבא, תזכורות..."
          />
          <button className={btn}>שמירה</button>
        </form>
      </section>

      {months.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">חודשים עם הערות</h3>
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {months.map((m) => (
              <li key={m.month}>
                <Link href={`${base}?month=${m.month}`} className="flex gap-3 py-2 hover:bg-line/40">
                  <span className="w-28 shrink-0 font-bold">{monthName(m.month)}</span>
                  <span className="truncate text-muted">{m.preview}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
