import { connection } from "next/server";
import { Suspense } from "react";
import { TopBar } from "@/components/Brand";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Loading } from "@/components/ui";
import { TeacherHeader, teacherGate } from "@/components/teacher";
import { FeedbackMessages, NeedsOverview, RequestsSection } from "@/components/TeacherSections";

// The class board for the teacher: what the class needs, requests with replies, and messages.
export default function TeacherPage(props: PageProps<"/c/[id]/teacher">) {
  return (
    <>
      <TopBar />
      <AutoRefresh seconds={10} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<Loading />}>
          <TeacherView params={props.params} />
        </Suspense>
      </main>
    </>
  );
}

async function TeacherView({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const gate = await teacherGate(params);
  if (!gate.cls) return gate.login;
  const { cls } = gate;

  return (
    <>
      <TeacherHeader cls={cls} active="board" />
      <NeedsOverview cls={cls} />
      <RequestsSection cls={cls} />
      <FeedbackMessages cls={cls} />
    </>
  );
}
