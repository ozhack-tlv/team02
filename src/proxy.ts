import { NextResponse, type NextRequest } from "next/server";

// The home page ("/") and the sign-in pages (/auth/...) are public.
// Everything else needs a session cookie.
// (The cookie's signature is verified on the server by getMe(); this is just the first gate.)
export function proxy(request: NextRequest) {
  if (!request.cookies.get("session")) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!auth|_next/static|_next/image|favicon.ico|fonts/).+)"],
};
