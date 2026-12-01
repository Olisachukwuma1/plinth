import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkRateLimits, signIn, userExists, userCreate } = vi.hoisted(() => ({
  checkRateLimits: vi.fn(),
  signIn: vi.fn(),
  userExists: vi.fn(),
  userCreate: vi.fn(),
}));

// The real package pulls in Next internals that Vitest cannot resolve; only AuthError is used.
vi.mock("next-auth", () => ({ AuthError: class AuthError extends Error { type = "CredentialsSignin"; } }));
vi.mock("next/headers",() => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }) }));
vi.mock("@/lib/auth", () => ({ signIn, signOut: vi.fn() }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/lib/password", () => ({ hashPassword: vi.fn(async () => "hashed") }));
vi.mock("@/models/user", () => ({ User: { exists: userExists, create: userCreate } }));
vi.mock("@/lib/rate-limit", async (original) => ({
  ...(await original<typeof import("@/lib/rate-limit")>()),
  checkRateLimits,
}));

import { loginAction, registerAction } from "@/app/actions/auth";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const login = form({ email: "Buyer@Example.com", password: "correct horse" });
const register = form({ name: "Buyer", email: "buyer@example.com", password: "correct horse battery" });

beforeEach(() => {
  [checkRateLimits, signIn, userExists, userCreate].forEach((m) => m.mockReset());
  checkRateLimits.mockResolvedValue({ ok: true });
  userExists.mockResolvedValue(null);
});

describe("login rate limit", () => {
  it("is keyed by IP and by a hash of the email, never the plain email", async () => {
    await loginAction({}, login);
    const [checks] = checkRateLimits.mock.calls[0] as [[string, string][]];
    expect(checks.map(([rule]) => rule)).toEqual(["loginIp", "loginEmail"]);
    expect(checks[0][1]).toBe("203.0.113.9");
    expect(checks[1][1]).not.toContain("buyer");
    expect(checks[1][1]).not.toContain("@");
  });

  it("stops a blocked caller before any password is checked", async () => {
    checkRateLimits.mockResolvedValue({ ok: false, retryAfterSeconds: 120 });
    const state = await loginAction({}, login);
    expect(state.retryAfterSeconds).toBe(120);
    expect(state.error).toContain("Too many attempts");
    expect(signIn).not.toHaveBeenCalled();
  });
});

describe("register rate limit", () => {
  it("stops a blocked caller before an account is created", async () => {
    checkRateLimits.mockResolvedValue({ ok: false, retryAfterSeconds: 3000 });
    const state = await registerAction({}, register);
    expect(state.retryAfterSeconds).toBe(3000);
    expect(userExists).not.toHaveBeenCalled();
    expect(userCreate).not.toHaveBeenCalled();
  });

  it("is keyed by IP and by email", async () => {
    await registerAction({}, register).catch(() => undefined);
    const [checks] = checkRateLimits.mock.calls[0] as [[string, string][]];
    expect(checks.map(([rule]) => rule)).toEqual(["registerIp", "registerEmail"]);
  });
});
