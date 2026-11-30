/**
 * API rate limiting (PAPI-004; spec 14.7).
 *
 * Fixed one-minute windows, separate buckets for reads and writes, per key and per
 * workspace with the stricter applying, and a session bucket so a script cannot use a
 * browser session to escape key limits. A client that keeps hammering after a 429 gets a
 * longer window, and the response says so. Numbers are `proposal` values.
 */

export const API_LIMITS = {
  windowMs: 60_000,
  keyRead: 600,
  keyWrite: 120,
  workspaceRead: 3000,
  workspaceWrite: 600,
  sessionRead: 1200,
  sessionWrite: 240,
  /** Hits after the limit that count as hammering and grow the window (rule 6). */
  hammerAfter: 20,
  maxPenaltyMultiplier: 8,
} as const

export type Kind = 'read' | 'write'

export interface Bucket {
  windowStart: number
  count: number
  /** Refusals in the current window, to detect hammering. */
  refused: number
  penalty: number
}

export interface RateDecision {
  allowed: boolean
  limit: number
  remaining: number
  /** Epoch seconds when the window resets. */
  resetAt: number
  /** Seconds to wait, on refusal only. */
  retryAfter?: number
  /** True when the window was lengthened because the client ignored the hint. */
  windowGrew?: boolean
}

export function rateHeaders(d: RateDecision): Record<string, string> {
  return {
    'x-ratelimit-limit': String(d.limit),
    'x-ratelimit-remaining': String(d.remaining),
    'x-ratelimit-reset': String(d.resetAt),
    ...(d.retryAfter === undefined ? {} : { 'retry-after': String(d.retryAfter) }),
  }
}

/** In-memory limiter. With more than one server a shared store is the truth (rule 7). */
export class ApiLimiter {
  private readonly buckets = new Map<string, Bucket>()

  private take(key: string, limit: number, now: number): RateDecision {
    let b = this.buckets.get(key)
    const span = (p: number) => API_LIMITS.windowMs * p
    if (!b || now >= b.windowStart + span(b.penalty))
      b = {
        windowStart: now,
        count: 0,
        refused: 0,
        penalty:
          b && b.refused >= API_LIMITS.hammerAfter
            ? Math.min(b.penalty * 2, API_LIMITS.maxPenaltyMultiplier)
            : 1,
      }
    const resetMs = b.windowStart + span(b.penalty)
    this.buckets.set(key, b)
    if (b.count >= limit) {
      b.refused += 1
      let windowGrew = false
      if (b.refused === API_LIMITS.hammerAfter && b.penalty < API_LIMITS.maxPenaltyMultiplier)
        windowGrew = true
      const reset = Math.ceil(resetMs / 1000)
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt: reset,
        retryAfter: Math.max(1, reset - Math.floor(now / 1000)),
        ...(windowGrew ? { windowGrew } : {}),
      }
    }
    b.count += 1
    return { allowed: true, limit, remaining: limit - b.count, resetAt: Math.ceil(resetMs / 1000) }
  }

  /**
   * Charge one request. Key requests hit the key bucket and the workspace bucket and the
   * stricter result (fewer remaining) is returned; session requests have their own bucket.
   */
  check(
    who:
      | { kind: 'key'; keyId: string; workspaceId: string }
      | { kind: 'session'; sessionId: string; workspaceId: string },
    kind: Kind,
    now: number,
  ): RateDecision {
    if (who.kind === 'session')
      return this.take(
        `s:${who.sessionId}:${kind}`,
        kind === 'read' ? API_LIMITS.sessionRead : API_LIMITS.sessionWrite,
        now,
      )
    const k = this.take(
      `k:${who.keyId}:${kind}`,
      kind === 'read' ? API_LIMITS.keyRead : API_LIMITS.keyWrite,
      now,
    )
    const w = this.take(
      `w:${who.workspaceId}:${kind}`,
      kind === 'read' ? API_LIMITS.workspaceRead : API_LIMITS.workspaceWrite,
      now,
    )
    if (!k.allowed) return k
    if (!w.allowed) return w
    return k.remaining <= w.remaining ? k : w
  }
}
