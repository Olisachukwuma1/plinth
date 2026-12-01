import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { redisConstructed, ratelimitConstructed, state, validateCart } = vi.hoisted(() => ({
  redisConstructed: vi.fn(),
  ratelimitConstructed: vi.fn(),
  state: { redisThrows: false },
  validateCart: vi.fn(),
}));

vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(config: unknown) {
      redisConstructed(config);
      if (state.redisThrows) throw new Error("Invalid URL");
    }
  },
}));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    class {
      constructor() {
        ratelimitConstructed();
      }
      limit = async () => ({ success: true, reset: Date.now() });
    },
    { slidingWindow: () => ({}) },
  ),
}));
vi.mock("@/lib/cart", () => ({ validateCart }));

// The module keeps its client and "warned" flag at module level, so load a fresh copy per test.
const loadLimiter = async () => {
  vi.resetModules();
  return import("@/lib/rate-limit");
};

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  state.redisThrows = false;
  redisConstructed.mockClear();
  ratelimitConstructed.mockClear();
  validateCart.mockReset().mockResolvedValue({ items: [], unavailable: [] });
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  error = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("production without Upstash variables", () => {
  it("allows every call, logs exactly one warning and never an error", async () => {
    const { checkRateLimits, RULES } = await loadLimiter();

    for (const rule of Object.keys(RULES) as (keyof typeof RULES)[]) {
      for (let i = 0; i < 50; i++) expect(await checkRateLimits([[rule, `key-${i}`]])).toEqual({ ok: true });
    }

    expect(process.env.NODE_ENV).toBe("production");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    const message = String(warn.mock.calls[0][0]);
    expect(message).toContain("optional");
    expect(message).toContain("UPSTASH_REDIS_REST_URL");
    expect(message).toContain("UPSTASH_REDIS_REST_TOKEN");
    expect(redisConstructed).not.toHaveBeenCalled(); // nothing tries to reach Redis
    expect(ratelimitConstructed).not.toHaveBeenCalled();
  });

  it("treats a half-configured setup the same way and names what is missing", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    const { checkRateLimits } = await loadLimiter();

    expect(await checkRateLimits([["loginIp", "1.2.3.4"]])).toEqual({ ok: true });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("UPSTASH_REDIS_REST_TOKEN");
    expect(String(warn.mock.calls[0][0])).not.toContain("UPSTASH_REDIS_REST_URL");
    expect(error).not.toHaveBeenCalled();
  });

  it("treats whitespace-only values as missing", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "   ");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "   ");
    const { checkRateLimits } = await loadLimiter();
    expect(await checkRateLimits([["checkout", "user:1"]])).toEqual({ ok: true });
    expect(redisConstructed).not.toHaveBeenCalled();
  });

  it("fails open, with one warning, if the Upstash client cannot even be created", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "not a url");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    state.redisThrows = true;
    const { checkRateLimits } = await loadLimiter();

    await expect(checkRateLimits([["loginIp", "1.2.3.4"]])).resolves.toEqual({ ok: true });
    await expect(checkRateLimits([["loginIp", "1.2.3.4"]])).resolves.toEqual({ ok: true });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
});

describe("the routes keep working in production without Upstash", () => {
  it("/api/cart/validate answers 200, never 429 or 500, however many times it is called", async () => {
    vi.resetModules();
    const { POST } = await import("@/app/api/cart/validate/route");
    const call = () =>
      POST(
        new NextRequest("http://localhost/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.9" },
          body: JSON.stringify([{ productId: "64b64c9a1f0a4d3e5c8e1a01", qty: 1 }]),
        }),
      );

    const statuses = new Set<number>();
    for (let i = 0; i < 100; i++) statuses.add((await call()).status);

    expect([...statuses]).toEqual([200]);
    expect(validateCart).toHaveBeenCalledTimes(100);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
});
