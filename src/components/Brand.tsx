import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/UserMenu";

// Shared look: a clean top bar with the site name and the signed-in user.

export function Logo() {
  return (
    <Link href="/" className="text-2xl font-extrabold tracking-tight text-mint">
      🎙️ קול הכיתה
    </Link>
  );
}

export function TopBar() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-4">
      <Logo />
      <Suspense fallback={null}>
        <UserMenu />
      </Suspense>
    </header>
  );
}

// A small section label above a heading.
export function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="w-fit rounded-full bg-indigo-100 px-3 py-0.5 text-sm font-bold text-indigo-700">{children}</p>
  );
}
