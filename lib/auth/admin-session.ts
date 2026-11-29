import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "dalilbox_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

type AdminSession = {
  exp: number;
  role: "admin";
  username: string;
  v: 1;
};

function credentials() {
  return {
    password: process.env.ADMIN_PASSWORD ?? "",
    secret: process.env.ADMIN_SESSION_SECRET ?? "",
    username: process.env.ADMIN_USERNAME?.trim() ?? "",
  };
}

export function isAdminAuthConfigured(): boolean {
  const { password, secret, username } = credentials();
  return username.length > 0 && password.length >= 12 && secret.length >= 32;
}

function safeEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left, "utf8").digest();
  const rightHash = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftHash, rightHash);
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64url");
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  if (!isAdminAuthConfigured()) return false;
  const expected = credentials();
  return safeEqual(username, expected.username) && safeEqual(password, expected.password);
}

export function createAdminSession(now = Date.now()): { expires: Date; token: string } {
  if (!isAdminAuthConfigured()) throw new Error("Admin authentication is not configured.");
  const { secret, username } = credentials();
  const expires = new Date(now + ADMIN_SESSION_MAX_AGE * 1000);
  const session: AdminSession = { exp: expires.getTime(), role: "admin", username, v: 1 };
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return { expires, token: `${payload}.${sign(payload, secret)}` };
}

export function verifyAdminSession(token: string | undefined, now = Date.now()): AdminSession | null {
  if (!token || !isAdminAuthConfigured()) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;

  const { secret, username } = credentials();
  if (!safeEqual(signature, sign(payload, secret))) return null;

  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<AdminSession>;
    if (value.v !== 1 || value.role !== "admin" || value.username !== username || typeof value.exp !== "number" || value.exp <= now) return null;
    return value as AdminSession;
  } catch {
    return null;
  }
}
