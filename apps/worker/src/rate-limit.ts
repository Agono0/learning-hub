/**
 * Best-effort fixed-window limiter for anonymous write endpoints. State lives in the isolate,
 * so it slows a single client hammering one instance; it is not a global quota. Edge rate
 * rules (Cloudflare) are still the real control. The map is size-capped so it cannot grow
 * without bound.
 */
const MAX_KEYS = 5000
const buckets = new Map<string, { start: number; count: number }>()

export function rateLimited(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const b = buckets.get(key)
  if (!b || now - b.start >= windowMs) {
    if (buckets.size >= MAX_KEYS) {
      for (const [k, v] of buckets) if (now - v.start >= windowMs) buckets.delete(k)
      if (buckets.size >= MAX_KEYS) buckets.clear()
    }
    buckets.set(key, { start: now, count: 1 })
    return false
  }
  b.count += 1
  return b.count > limit
}

export function resetRateLimits(): void {
  buckets.clear()
}

export function clientKey(request: Request): string {
  return request.headers.get('CF-Connecting-IP') ?? 'unknown'
}
