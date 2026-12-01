import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { limitMock, constructed } = vi.hoisted(() => ({ limitMock: vi.fn(), constructed: [] as unknown[] }));

vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(public config: unknown) {}
  },
}));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    class {
      limit = limitMock;
      constructor(options: unknown) {
        constructed.push(options);
      }
    },
    { slidingWindow: (limit: number, window: string) => ({ kind: "sliding", limit, window }) },
  ),
}));

// The module keeps its Redis client and "warned" flag at module level, so load a fresh copy per test.
const load = async () => {
  vi.resetModules();
  return import("@/lib/rate-limit");
};

beforeEach(() => {
  limitMock.mockReset();
  constructed.length = 0;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});
afterEach(() => vi.restoreAllMocks());

describe("without Upstash configured", () => {
  it("allows every call and logs exactly one warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { checkRateLimits } = await load();

    for (let i = 0; i < 5; i++) expect(await checkRateLimits([["loginIp", "1.2.3.4"]])).toEqual({ ok: true });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("UPSTASH_REDIS_REST_URL");
    expect(limitMock).not.toHaveBeenCalled();
  });
});

describe("with Upstash configured", () => {
  beforeEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  });

  it("allows a call that is under the limit", async () => {
    limitMock.mockResolvedValue({ success: true, reset: Date.now() + 1000 });
    const { checkRateLimits } = await load();
    expect(await checkRateLimits([["cartValidate", "1.2.3.4"]])).toEqual({ ok: true });
  });

  it("blocks a call over the limit and reports how many seconds to wait", async () => {
    limitMock.mockResolvedValue({ success: false, reset: Date.now() + 42_000 });
    const { checkRateLimits } = await load();
    const result = await checkRateLimits([["checkout", "user:1"]]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(41);
    if (!result.ok) expect(result.retryAfterSeconds).toBeLessThanOrEqual(42);
  });

  it("never reports a wait shorter than one second", async () => {
    limitMock.mockResolvedValue({ success: false, reset: Date.now() - 5000 });
    const { checkRateLimits } = await load();
    const result = await checkRateLimits([["checkout", "user:1"]]);
    expect(result).toEqual({ ok: false, retryAfterSeconds: 1 });
  });

  it("when several keys are checked and any is over, blocks with the longest wait", async () => {
    limitMock
      .mockResolvedValueOnce({ success: false, reset: Date.now() + 10_000 })
      .mockResolvedValueOnce({ success: false, reset: Date.now() + 90_000 })
      .mockResolvedValueOnce({ success: true, reset: Date.now() });
    const { checkRateLimits } = await load();
    const result = await checkRateLimits([
      ["loginIp", "ip"],
      ["loginEmail", "email"],
      ["loginIp", "other"],
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(89);
  });

  it("uses a per-rule prefix and a sliding window from the rule table", async () => {
    limitMock.mockResolvedValue({ success: true, reset: Date.now() });
    const { checkRateLimits, RULES } = await load();
    await checkRateLimits([["registerEmail", "x"]]);
    expect(constructed[0]).toMatchObject({
      prefix: expect.stringContaining(":rl:registerEmail"),
      limiter: { kind: "sliding", limit: RULES.registerEmail.limit, window: RULES.registerEmail.window },
    });
  });

  it("fails open when Redis is down, so an outage cannot lock everyone out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    limitMock.mockRejectedValue(new Error("redis unreachable"));
    const { checkRateLimits } = await load();
    expect(await checkRateLimits([["loginIp", "1.2.3.4"]])).toEqual({ ok: true });
  });
});

describe("helpers", () => {
  it("hashes emails so they never become Redis keys, ignoring case", async () => {
    const { hashKey } = await load();
    expect(hashKey("Buyer@Example.com")).toBe(hashKey("buyer@example.com"));
    expect(hashKey("buyer@example.com")).not.toContain("buyer");
    expect(hashKey("buyer@example.com")).toHaveLength(32);
  });

  it("reads the client IP from the first x-forwarded-for entry", async () => {
    const { clientIp } = await load();
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(new Headers())).toBe("unknown");
  });

  it("formats waits for people", async () => {
    const { formatWait } = await load();
    expect(formatWait(1)).toBe("1 second");
    expect(formatWait(45)).toBe("45 seconds");
    expect(formatWait(200)).toBe("4 minutes");
  });
});
