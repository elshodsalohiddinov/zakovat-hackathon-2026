import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/auth/admin-session";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = verifyAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (pathname === "/admin/login") {
    if (session) return NextResponse.redirect(new URL("/admin", request.url));
    if (request.nextUrl.searchParams.has("username") || request.nextUrl.searchParams.has("password")) {
      const cleanUrl = new URL("/admin/login", request.url);
      const next = request.nextUrl.searchParams.get("next");
      if (next) cleanUrl.searchParams.set("next", next);
      return NextResponse.redirect(cleanUrl);
    }
    return NextResponse.next();
  }
  if (!session) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
