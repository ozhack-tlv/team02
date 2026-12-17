import Link from "next/link";
import { Label, TopBar } from "@/components/Brand";
import { StudentForm } from "@/components/AuthForms";

export default function StudentSignInPage() {
  return (
    <>
      <TopBar path="/auth/student" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-16">
        <Link href="/" className="text-sm text-dim hover:text-mint">→ לדף הבית</Link>
        <Label>STUDENT</Label>
        <h1 className="text-4xl font-bold">כניסת תלמיד/ה</h1>
        <p className="text-muted">כתבו את השם שלכם ואת קוד התלמידים שקיבלתם.</p>
        <StudentForm />
      </main>
    </>
  );
}
