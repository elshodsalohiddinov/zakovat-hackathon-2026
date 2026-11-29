import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/auth/admin-session";

export function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const requestHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
      if (new URL(origin).host !== requestHost) return NextResponse.json({ message: "So‘rov rad etildi." }, { status: 403 });
    } catch {
      return NextResponse.json({ message: "So‘rov rad etildi." }, { status: 403 });
    }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { expires: new Date(0), httpOnly: true, maxAge: 0, path: "/", sameSite: "strict", secure: process.env.NODE_ENV === "production" });
  return response;
}
