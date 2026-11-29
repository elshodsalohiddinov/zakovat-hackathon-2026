import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAdminSession, isAdminAuthConfigured, verifyAdminCredentials, verifyAdminSession } from "@/lib/auth/admin-session";

const original = { password: process.env.ADMIN_PASSWORD, secret: process.env.ADMIN_SESSION_SECRET, username: process.env.ADMIN_USERNAME };

beforeEach(() => {
  process.env.ADMIN_USERNAME = "admin-test";
  process.env.ADMIN_PASSWORD = "strong-test-password";
  process.env.ADMIN_SESSION_SECRET = "test-secret-that-is-longer-than-thirty-two-characters";
});

afterEach(() => {
  if (original.username === undefined) delete process.env.ADMIN_USERNAME; else process.env.ADMIN_USERNAME = original.username;
  if (original.password === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = original.password;
  if (original.secret === undefined) delete process.env.ADMIN_SESSION_SECRET; else process.env.ADMIN_SESSION_SECRET = original.secret;
});

describe("admin authentication", () => {
  it("requires sufficiently strong server configuration", () => {
    expect(isAdminAuthConfigured()).toBe(true);
    process.env.ADMIN_SESSION_SECRET = "short";
    expect(isAdminAuthConfigured()).toBe(false);
  });

  it("checks both username and password", () => {
    expect(verifyAdminCredentials("admin-test", "strong-test-password")).toBe(true);
    expect(verifyAdminCredentials("admin-test", "wrong-password")).toBe(false);
    expect(verifyAdminCredentials("wrong-admin", "strong-test-password")).toBe(false);
  });

  it("accepts a signed active session and rejects tampering or expiry", () => {
    const now = Date.now();
    const { token } = createAdminSession(now);
    expect(verifyAdminSession(token, now)?.role).toBe("admin");
    expect(verifyAdminSession(`${token}x`, now)).toBeNull();
    expect(verifyAdminSession(token, now + 9 * 60 * 60 * 1000)).toBeNull();
  });
});
