import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { fetchStaffRole } from "@/lib/auth/roles";
import { isPublicEnvConfigured } from "@/lib/env";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts`.
 * Responsibilities:
 *  - refresh Supabase cookies on every request;
 *  - require a session for /staff and /admin;
 *  - verify the role from the staff table server-side.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Missing env must not crash public pages. Protected areas show a clear
  // configuration error on the login page instead.
  if (!isPublicEnvConfigured()) {
    const isProtected =
      (pathname.startsWith("/staff") && pathname !== "/staff/login") ||
      pathname.startsWith("/admin");

    if (isProtected) {
      const loginUrl = new URL("/staff/login", request.url);
      loginUrl.searchParams.set("error", "config");
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  const { response, supabase, user } = await updateSession(request);

  const isLogin = pathname === "/staff/login";
  const isAccessDenied = pathname === "/staff/access-denied";
  const isStaffArea = pathname.startsWith("/staff") && !isLogin && !isAccessDenied;
  const isAdminArea = pathname.startsWith("/admin");

  if (!isLogin && !isStaffArea && !isAdminArea) {
    return response;
  }

  if (!user) {
    if (isLogin || isAccessDenied) return response;
    const loginUrl = new URL("/staff/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const role = await fetchStaffRole(supabase, user.id);

  if (!role) {
    if (isAccessDenied) return response;
    return NextResponse.redirect(new URL("/staff/access-denied", request.url));
  }

  if (isLogin) {
    return NextResponse.redirect(
      new URL(role === "admin" ? "/admin" : "/staff", request.url),
    );
  }

  if (isAccessDenied) {
    return NextResponse.redirect(
      new URL(role === "admin" ? "/admin" : "/staff", request.url),
    );
  }

  if (isAdminArea && role !== "admin") {
    return NextResponse.redirect(new URL("/staff/access-denied", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
