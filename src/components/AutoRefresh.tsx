"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-fetches the server data every few seconds so the teacher sees live updates.
// Skips a tick while the teacher is typing, so a reply in progress is not interrupted.
export function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      router.refresh();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return null;
}
