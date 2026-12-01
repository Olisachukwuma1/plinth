import { NextResponse } from "next/server";
import { z } from "zod";

export function jsonError(status: number, error: string, details?: unknown) {
  return NextResponse.json(details === undefined ? { error } : { error, details }, { status });
}

export function validationError(err: z.ZodError) {
  return jsonError(400, "Invalid request", z.flattenError(err));
}

export function serverError(err: unknown) {
  // Log the message only, never the full error object.
  console.error("API error:", err instanceof Error ? err.message : "unknown");
  return jsonError(500, "Internal server error");
}

/** 429 with a Retry-After header (seconds), for routes whose caller is over a rate limit. */
export function tooManyRequests(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Too many requests", details: { retryAfterSeconds } },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
