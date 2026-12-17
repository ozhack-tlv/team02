import { connection } from "next/server";
import { signOut } from "@/app/auth/actions";
import { getMe } from "@/lib/auth";

// Shows who is signed in + a sign-out button (renders nothing when signed out).
export async function UserMenu() {
  await connection();
  const me = await getMe();
  if (!me) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-muted">
        {me.name} · <span className="text-mint">{me.role === "teacher" ? "מורה" : me.role === "moderator" ? "מודרטור" : "תלמיד/ה"}</span>
      </span>
      <form action={signOut}>
        <button className="border border-line px-3 py-1 text-muted transition hover:border-mint hover:text-mint">
          יציאה
        </button>
      </form>
    </div>
  );
}
