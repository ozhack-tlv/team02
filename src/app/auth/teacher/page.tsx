import Link from "next/link";
import { TopBar } from "@/components/Brand";
import { TeacherForm } from "@/components/AuthForms";

export default function TeacherSignInPage() {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-16">
        <Link href="/" className="text-sm text-dim hover:text-mint">→ לדף הבית</Link>
        <h1 className="text-2xl font-semibold tracking-tight">כניסת מורה</h1>
        <p className="text-muted">היכנסו עם שם המשתמש והסיסמה שקיבלתם מהצוות. מודרטור נכנס מכאן גם כן.</p>
        <TeacherForm />
      </main>
    </>
  );
}
