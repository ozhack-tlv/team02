import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

// This page was merged into another one; old links still work.
export default function Page(props: PageProps<"/c/[id]/teacher/announcements">) {
  return (
    <Suspense fallback={null}>
      <Go params={props.params} />
    </Suspense>
  );
}

async function Go({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  redirect(`/c/${id}/teacher/chat`);
  return null;
}
