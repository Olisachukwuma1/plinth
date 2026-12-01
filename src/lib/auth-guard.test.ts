import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, findById, redirectMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  findById: vi.fn(),
  // Next's redirect() throws; mimic that so code after it never runs.
  redirectMock: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT:${to}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/user", () => ({
  User: { findById: (...args: unknown[]) => ({ select: () => ({ lean: () => findById(...args) }) }) },
}));

import { READ_ONLY_MESSAGE, requireAdminMutation, requireStaff } from "@/lib/auth-guard";

/** The JWT says one thing, the database says another: the database must win. */
const signedIn = (jwtRole: string, dbRole: string | null) => {
  authMock.mockResolvedValue({ user: { id: "u1", role: jwtRole } });
  findById.mockResolvedValue(dbRole ? { role: dbRole } : null);
};

beforeEach(() => {
  authMock.mockReset();
  findById.mockReset();
  redirectMock.mockClear();
});

describe("requireStaff (viewing the admin area)", () => {
  it("lets an admin and the demo user in", async () => {
    signedIn("admin", "admin");
    expect(await requireStaff()).toEqual({ id: "u1", role: "admin" });
    signedIn("demo", "demo");
    expect(await requireStaff()).toEqual({ id: "u1", role: "demo" });
  });

  it("sends a signed-out visitor to the login page", async () => {
    authMock.mockResolvedValue(null);
    await expect(requireStaff("/admin")).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=%2Fadmin");
  });

  it("sends a customer home", async () => {
    signedIn("user", "user");
    await expect(requireStaff()).rejects.toThrow("NEXT_REDIRECT:/");
  });

  it("re-checks the database: a customer with a forged admin token is turned away", async () => {
    signedIn("admin", "user");
    await expect(requireStaff()).rejects.toThrow("NEXT_REDIRECT:/");
  });

  it("turns away a deleted user", async () => {
    signedIn("admin", null);
    await expect(requireStaff()).rejects.toThrow("NEXT_REDIRECT:/");
  });
});

describe("requireAdminMutation (changing data)", () => {
  it("allows a real admin", async () => {
    signedIn("admin", "admin");
    expect(await requireAdminMutation()).toEqual({ ok: true, id: "u1" });
  });

  it("refuses the demo user with the read-only message", async () => {
    signedIn("demo", "demo");
    expect(await requireAdminMutation()).toEqual({ ok: false, error: READ_ONLY_MESSAGE, forbidden: true });
  });

  it("refuses an admin who was demoted to demo after their token was issued", async () => {
    signedIn("admin", "demo"); // the JWT still says admin
    const result = await requireAdminMutation();
    expect(result.ok).toBe(false);
  });

  it("never lets a customer or a visitor through", async () => {
    signedIn("user", "user");
    await expect(requireAdminMutation()).rejects.toThrow("NEXT_REDIRECT:/");
    authMock.mockResolvedValue(null);
    await expect(requireAdminMutation()).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});
