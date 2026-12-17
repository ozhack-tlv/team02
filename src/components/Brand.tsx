import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/UserMenu";

// Shared look: a clean top bar with the site name and the signed-in user.

export function Logo() {
  return (
    <Link href="/" className="font-display text-xl font-bold text-paper">
      קול הכיתה
    </Link>
  );
}

export function TopBar() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-3">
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
    <h2 className="flex items-center gap-2 font-display text-base font-bold text-paper">
      <span aria-hidden className="h-px w-4 bg-paper" />
      {children}
    </h2>
  );
}
