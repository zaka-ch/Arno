import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/session";

const PROTECTED_ROUTES = ["/chat", "/onboarding", "/settings"];

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!user && PROTECTED_ROUTES.some((route) => pathname.startsWith(route))) {
    return redirectTo("/account", request, response);
  }
  if (user && pathname === "/account") {
    return redirectTo("/chat", request, response);
  }
  return response;
}

/** Redirects while keeping any session cookies Supabase just refreshed. */
function redirectTo(pathname: string, request: NextRequest, from: NextResponse) {
  const redirect = NextResponse.redirect(new URL(pathname, request.url));
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
