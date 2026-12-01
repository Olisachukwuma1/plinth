import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, findById } = vi.hoisted(() => ({ authMock: vi.fn(), findById: vi.fn() }));

vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/user", () => ({
  User: { findById: (...args: unknown[]) => ({ select: () => ({ lean: () => findById(...args) }) }) },
}));

import { POST } from "./route";

const SECRET = "test-api-secret-value";
const post = (body: unknown) =>
  new NextRequest("http://localhost/api/admin/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const valid = { contentType: "image/png", size: 1024 };

beforeEach(() => {
  authMock.mockReset();
  findById.mockReset();
  process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
  process.env.CLOUDINARY_API_KEY = "123456789";
  process.env.CLOUDINARY_API_SECRET = SECRET;
});

describe("POST /api/admin/uploads/sign", () => {
  it("rejects a signed-out request with 401 and signs nothing", async () => {
    authMock.mockResolvedValue(null);
    const res = await POST(post(valid));
    expect(res.status).toBe(401);
    expect(JSON.stringify(await res.json())).not.toContain("signature");
  });

  it("rejects a signed-in customer with 403", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "user" } });
    findById.mockResolvedValue({ role: "user" });
    const res = await POST(post(valid));
    expect(res.status).toBe(403);
  });

  it("rejects the read-only demo user with 403 and the read-only message", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "demo" } });
    findById.mockResolvedValue({ role: "demo" });
    const res = await POST(post(valid));
    expect(res.status).toBe(403);
    expect(String((await res.json()).error).toLowerCase()).toContain("read-only");
  });

  it("re-checks the role in the database: a stale admin token is rejected", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "admin" } }); // the JWT still says admin
    findById.mockResolvedValue({ role: "user" }); // but the user was demoted
    const res = await POST(post(valid));
    expect(res.status).toBe(403);
  });

  it("rejects a deleted user", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "admin" } });
    findById.mockResolvedValue(null);
    expect((await POST(post(valid))).status).toBe(403);
  });

  describe("as an admin", () => {
    beforeEach(() => {
      authMock.mockResolvedValue({ user: { id: "a1", role: "admin" } });
      findById.mockResolvedValue({ role: "admin" });
    });

    it("returns a signature and pinned params, and never the API secret", async () => {
      const res = await POST(post(valid));
      const text = JSON.stringify(await res.json());
      expect(res.status).toBe(200);
      expect(text).toContain("signature");
      expect(text).toContain("jpg,png,webp");
      expect(text).toContain("plinth/products");
      expect(text).not.toContain(SECRET);
    });

    it("rejects unsupported file types and files over 5 MB with 400", async () => {
      expect((await POST(post({ contentType: "image/gif", size: 100 }))).status).toBe(400);
      expect((await POST(post({ contentType: "application/pdf", size: 100 }))).status).toBe(400);
      expect((await POST(post({ contentType: "image/png", size: 5 * 1024 * 1024 + 1 }))).status).toBe(400);
      expect((await POST(post({ contentType: "image/png", size: 0 }))).status).toBe(400);
      expect((await POST(post({ contentType: "image/png" }))).status).toBe(400);
    });

    it("returns 503 when Cloudinary is not configured", async () => {
      delete process.env.CLOUDINARY_API_SECRET;
      expect((await POST(post(valid))).status).toBe(503);
    });
  });
});
