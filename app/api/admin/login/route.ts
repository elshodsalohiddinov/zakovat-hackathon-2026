import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE, createAdminSession, isAdminAuthConfigured, verifyAdminCredentials } from "@/lib/auth/admin-session";

const schema = z.object({ password: z.string().min(1).max(256), username: z.string().min(1).max(128) });
const attempts = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 5;
const WINDOW_MS = 15 * 60 * 1000;

function clientKey(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

function safeNext(value: unknown): string {
  return typeof value === "string" && value.startsWith("/admin") && !value.startsWith("/admin/login") && !value.startsWith("//") ? value : "/admin";
}

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const requestHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === requestHost;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const isForm = request.headers.get("content-type")?.includes("application/x-www-form-urlencoded") || request.headers.get("content-type")?.includes("multipart/form-data");
  let nextPath = "/admin";
  const respondWithError = (message: string, status: number, code: string) => {
    if (!isForm) return NextResponse.json({ message }, { status });
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("error", code);
    url.searchParams.set("next", nextPath);
    return NextResponse.redirect(url, 303);
  };

  if (!isSameOrigin(request)) return respondWithError("So‘rov rad etildi.", 403, "forbidden");
  if (!isAdminAuthConfigured()) return respondWithError("Admin kirishi hali sozlanmagan.", 503, "config");

  const key = clientKey(request);
  const now = Date.now();
  const current = attempts.get(key);
  if (current && current.resetAt > now && current.count >= LIMIT) {
    return respondWithError("Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.", 429, "rate");
  }

  let body: unknown;
  try {
    if (isForm) {
      const form = await request.formData();
      nextPath = safeNext(form.get("next"));
      body = { password: form.get("password"), username: form.get("username") };
    } else {
      body = await request.json();
    }
  } catch { body = null; }
  const parsed = schema.safeParse(body);
  if (!parsed.success || !verifyAdminCredentials(parsed.data.username, parsed.data.password)) {
    const next = current && current.resetAt > now ? { count: current.count + 1, resetAt: current.resetAt } : { count: 1, resetAt: now + WINDOW_MS };
    attempts.set(key, next);
    return respondWithError("Login yoki parol noto‘g‘ri.", 401, "credentials");
  }

  attempts.delete(key);
  const session = createAdminSession(now);
  const response = isForm ? NextResponse.redirect(new URL(nextPath, request.url), 303) : NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, session.token, {
    expires: session.expires, httpOnly: true, maxAge: ADMIN_SESSION_MAX_AGE, path: "/", priority: "high", sameSite: "strict", secure: process.env.NODE_ENV === "production",
  });
  return response;
}
