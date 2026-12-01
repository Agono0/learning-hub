/**
 * The public certificate check (spec LMS-133, LMS-233). Anyone holding a code can look it up
 * without an account, so this is the one place that has to be careful about what leaves: the
 * course title, the state and the dates, and the holder's name only when the holder chose to show
 * it. Never a score, a reason, a note, an id or the course's other certificates. A limiter keeps
 * lookups slow per address and overall, and states the limit once it is hit.
 */
import type { CertificateDisplayState } from './certificates'

export const VERIFY_PER_ADDRESS = 10
export const VERIFY_GLOBAL = 120
export const VERIFY_WINDOW_MS = 60_000

export type VerifyDecision =
  | { allowed: true }
  | { allowed: false; scope: 'address' | 'overall'; retryAfterSec: number; message: string }

/** Timestamps only. `addressHash` is null when no usable address exists, and then only the overall limit applies. */
export function createVerifyLimiter(
  limits = {
    perAddress: VERIFY_PER_ADDRESS,
    global: VERIFY_GLOBAL,
    windowMs: VERIFY_WINDOW_MS,
  },
) {
  const byAddress = new Map<string, number[]>()
  let overall: number[] = []
  const keep = (list: number[], now: number) => list.filter((t) => now - t < limits.windowMs)
  const retry = (list: number[], now: number) =>
    Math.max(1, Math.ceil(((list[0] ?? now) + limits.windowMs - now) / 1000))
  return {
    check(addressHash: string | null, now: number): VerifyDecision {
      overall = keep(overall, now)
      if (overall.length >= limits.global) {
        return {
          allowed: false,
          scope: 'overall',
          retryAfterSec: retry(overall, now),
          message: `Too many checks right now. Try again in a minute.`,
        }
      }
      if (addressHash !== null) {
        const mine = keep(byAddress.get(addressHash) ?? [], now)
        byAddress.set(addressHash, mine)
        if (mine.length >= limits.perAddress) {
          return {
            allowed: false,
            scope: 'address',
            retryAfterSec: retry(mine, now),
            message: `Too many checks. The limit is ${limits.perAddress} per minute.`,
          }
        }
        mine.push(now)
        // Drop idle addresses so the table cannot grow without bound.
        if (byAddress.size > 5000) {
          for (const [k, v] of byAddress) if (keep(v, now).length === 0) byAddress.delete(k)
        }
      }
      overall.push(now)
      return { allowed: true }
    },
  }
}

/**
 * What a code check hands the public body builder. A type alias, not an interface: the extra fields a
 * caller may pass then still satisfy the index signature (an interface has none, so a `CodeCheck`
 * could not be passed to it without a cast).
 */
export type VerifyInput = {
  found: boolean
  state?: CertificateDisplayState
  courseTitle?: string
  issuedAt?: string
  expiresAt?: string | null
  holderName?: string
  [extra: string]: unknown
}

export interface PublicVerifyBody {
  found: boolean
  state?: CertificateDisplayState
  courseTitle?: string
  issuedAt?: string
  expiresAt?: string | null
  holderName?: string
}

/**
 * The only shape the public route returns. Fields are copied one by one, so anything else on the
 * input (a score, a reason, an id) cannot reach a visitor. A revoked certificate shows its state
 * and course title only. A miss is the same short body for a mistyped, partial or unknown code.
 */
export function publicVerifyBody(r: VerifyInput): PublicVerifyBody {
  if (!r.found || !r.state) return { found: false }
  if (r.state === 'revoked') {
    return { found: true, state: 'revoked', courseTitle: r.courseTitle }
  }
  return {
    found: true,
    state: r.state,
    courseTitle: r.courseTitle,
    issuedAt: r.issuedAt,
    expiresAt: r.expiresAt ?? null,
    ...(r.holderName ? { holderName: r.holderName } : {}),
  }
}

/** Headers for every answer: not stored, not indexed, no referrer. */
export const VERIFY_HEADERS: Readonly<Record<string, string>> = {
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
}
