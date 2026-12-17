import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/UserMenu";

// Shared look: a clean top bar with the site name and the signed-in user.

export function Logo() {
  return (
    <Link href="/" className="text-lg font-semibold tracking-tight text-paper">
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
    <p className="text-xs font-semibold tracking-wide text-dim">{children}</p>
  );
}
