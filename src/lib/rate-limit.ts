import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { SITE_SLUG } from "@/lib/site";

type Unit = "s" | "m" | "h";
type Rule = { limit: number; window: `${number} ${Unit}` };

/** How many calls each key may make per sliding window. */
export const RULES = {
  loginIp: { limit: 20, window: "15 m" },
  loginEmail: { limit: 8, window: "15 m" },
  registerIp: { limit: 5, window: "1 h" },
  registerEmail: { limit: 3, window: "1 h" },
  cartValidate: { limit: 60, window: "1 m" },
  checkout: { limit: 10, window: "1 m" },
  uploadSign: { limit: 30, window: "1 m" },
} as const satisfies Record<string, Rule>;

export type RuleName = keyof typeof RULES;
export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

let redis: Redis | null | undefined; // undefined = not set up yet, null = not configured
const limiters = new Map<RuleName, Ratelimit>();
let warned = false;

/** One warning per process, in every environment (production included). Never an error. */
function warnOnce(message: string) {
  if (warned) return;
  warned = true;
  console.warn(message);
}

/**
 * Rate limiting is optional. Without Upstash credentials, or if the client cannot be set up,
 * this returns null and every check is skipped (fails open). It never throws.
 */
function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    const missing = [!url && "UPSTASH_REDIS_REST_URL", !token && "UPSTASH_REDIS_REST_TOKEN"].filter(Boolean).join(" and ");
    warnOnce(`Rate limiting is OFF (it is optional): ${missing} not set, so requests are not limited.`);
    redis = null;
    return null;
  }
  try {
    redis = new Redis({ url, token });
  } catch (err) {
    warnOnce(`Rate limiting is OFF: the Upstash settings could not be used (${err instanceof Error ? err.name : "unknown error"}).`);
    redis = null;
  }
  return redis;
}

/** Checks one key against one rule. Skips (allows) when Upstash is not configured or unreachable. */
async function check(rule: RuleName, identifier: string): Promise<RateLimitResult> {
  const client = getRedis();
  if (!client) return { ok: true };

  try {
    let limiter = limiters.get(rule);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: client,
        limiter: Ratelimit.slidingWindow(RULES[rule].limit, RULES[rule].window),
        prefix: `${SITE_SLUG}:rl:${rule}`,
      });
      limiters.set(rule, limiter);
    }
    const res = await limiter.limit(identifier);
    if (res.success) return { ok: true };
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)) };
  } catch (err) {
    // Fail open: a Redis outage must not lock every customer out.
    console.error("Rate limit check failed:", err instanceof Error ? err.name : "unknown");
    return { ok: true };
  }
}

/** Runs several checks. If any is over its limit, returns the longest wait. */
export async function checkRateLimits(checks: [RuleName, string][]): Promise<RateLimitResult> {
  const results = await Promise.all(checks.map(([rule, id]) => check(rule, id)));
  const blocked = results.filter((r): r is { ok: false; retryAfterSeconds: number } => !r.ok);
  if (blocked.length === 0) return { ok: true };
  return { ok: false, retryAfterSeconds: Math.max(...blocked.map((b) => b.retryAfterSeconds)) };
}

/** Hashes a value (such as an email) so personal data is never stored as a Redis key. */
export const hashKey = (value: string) => createHash("sha256").update(value.toLowerCase()).digest("hex").slice(0, 32);

/** Best-effort client IP. Behind Vercel the platform sets x-forwarded-for. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

/** "45 seconds" or "3 minutes", for messages shown to people. */
export function formatWait(seconds: number): string {
  return seconds < 90 ? `${seconds} second${seconds === 1 ? "" : "s"}` : `${Math.ceil(seconds / 60)} minutes`;
}
