/**
 * Shared in-memory rate limiter.
 *
 * This is the same sliding-window-by-fixed-window pattern already duplicated
 * per-route under app/api/community/* (threads, blogs, tutorials, search,
 * reports, comments) — extracted here so new routes reuse it instead of
 * copy-pasting another Map. Resets on process restart/redeploy, same
 * trade-off the existing copies already accept; swap the internals for a
 * shared store (Upstash/Redis) later if multi-instance deployment needs it.
 */

const buckets = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export function checkRateLimit(
  key: string,
  opts: { windowMs: number; max: number }
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now > existing.resetAt) {
    const resetAt = now + opts.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: opts.max - 1, resetAt };
  }

  if (existing.count >= opts.max) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count++;
  return { allowed: true, remaining: opts.max - existing.count, resetAt: existing.resetAt };
}

/** Best-effort client IP for unauthenticated routes (signin/signup) where there's no user id yet. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}
