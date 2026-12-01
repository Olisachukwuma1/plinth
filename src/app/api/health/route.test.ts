import { beforeEach, describe, expect, it, vi } from "vitest";

const { connectDB } = vi.hoisted(() => ({ connectDB: vi.fn() }));
vi.mock("@/lib/db", () => ({ connectDB }));

import { GET } from "./route";

beforeEach(() => {
  // Braces matter: returning the mock would make Vitest call it as a teardown hook.
  connectDB.mockReset();
});

describe("GET /api/health", () => {
  it("returns 200 when the database answers a ping", async () => {
    connectDB.mockResolvedValue({ connection: { db: { admin: () => ({ ping: async () => ({ ok: 1 }) }) } } });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", db: "up" });
  });

  it("returns 503 with the standard { error } shape when the database is down", async () => {
    connectDB.mockRejectedValue(new Error("connection refused at secret-host"));
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body).toEqual({ error: "Database unavailable" });
    expect(JSON.stringify(body)).not.toContain("secret-host");
  });
});
