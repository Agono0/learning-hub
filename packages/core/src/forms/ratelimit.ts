/**
 * Rate limits and the local challenge for a public form (FRS-005 rules 2 to
 * 6 and 10, spec 14.3).
 *
 * Everything here is pure and takes the clock as an argument. The numbers
 * are `[unverified]` until measured on our own infrastructure (FRM-004).
 * The challenge is a small proof of work solved in the browser: no third
 * party widget, no cookie (rule 10), and it is offered when a client nears
 * the limit, not only when it is hit (rule 4).
 */
import { constantTimeEqual, hmacSha256, sha256, toHex, utf8 } from '../crypto-sync'

export const RATE_LIMITS = {
  /** Per published link, per minute. [unverified] */
  perLinkPerMinute: 120,
  /** Per client address hash, per minute. [unverified] */
  perClientPerMinute: 10,
  /** A challenge is offered from this fraction of the client limit (rule 4). */
  challengeAtFraction: 0.6,
  /** An identical body from one client inside this window is a duplicate
   * burst (rule 3). [unverified] */
  duplicateWindowSeconds: 30,
  /** Leading zero bits the proof of work needs. ~2^14 hashes, instant for a
   * person, costly for a flood. [unverified] */
  challengeBits: 14,
  challengeTtlSeconds: 300,
} as const

export type RateDecision = 'allow' | 'challenge' | 'refuse_rate' | 'refuse_duplicate'

/** A salted hash of the client address (the Data note: no raw address is
 * stored). The salt should rotate daily so the hash cannot track a person
 * across days. */
export function hashClient(salt: string, address: string): string {
  return toHex(sha256(utf8(`${salt}|${address}`)))
}

/** In-memory sliding windows. One tracker per server process; state is a
 * counter of recent timestamps, never an address. */
export function createRateTracker(limits: typeof RATE_LIMITS = RATE_LIMITS) {
  const link = new Map<string, number[]>()
  const client = new Map<string, number[]>()
  const bodies = new Map<string, number>()
  const recent = (m: Map<string, number[]>, key: string, nowMs: number, spanMs: number) => {
    const kept = (m.get(key) ?? []).filter((t) => nowMs - t < spanMs)
    m.set(key, kept)
    return kept
  }
  return {
    /**
     * Decide and record one attempt. `clientHash` is null when the client
     * cannot be told apart (no usable address): then only the per-link limit
     * applies, so a private-browsing person is never blocked by a guess.
     */
    check(
      linkId: string,
      clientHash: string | null,
      bodyHash: string,
      nowMs: number,
      opts: { challengeSolved?: boolean } = {},
    ): RateDecision {
      const l = recent(link, linkId, nowMs, 60_000)
      if (l.length >= limits.perLinkPerMinute) return 'refuse_rate'
      if (clientHash) {
        const c = recent(client, `${linkId}|${clientHash}`, nowMs, 60_000)
        if (c.length >= limits.perClientPerMinute) return 'refuse_rate'
        const key = `${linkId}|${clientHash}|${bodyHash}`
        const seen = bodies.get(key)
        if (seen !== undefined && nowMs - seen < limits.duplicateWindowSeconds * 1000)
          return 'refuse_duplicate'
        const nearing =
          c.length + 1 >= Math.ceil(limits.perClientPerMinute * limits.challengeAtFraction)
        if (nearing && !opts.challengeSolved) return 'challenge'
        c.push(nowMs)
        bodies.set(key, nowMs)
      }
      l.push(nowMs)
      return 'allow'
    },
  }
}

export interface Challenge {
  nonce: string
  expires: number
  bits: number
  mac: string
}

const macOf = (secret: string, linkId: string, nonce: string, expires: number, bits: number) =>
  toHex(hmacSha256(utf8(secret), utf8(`${linkId}|${nonce}|${expires}|${bits}`)))

/** Issue a challenge bound to the link and signed by the server, so it
 * cannot be forged or replayed on another form. */
export function issueChallenge(
  secret: string,
  linkId: string,
  nowMs: number,
  nonce: string,
  limits: typeof RATE_LIMITS = RATE_LIMITS,
): Challenge {
  const expires = nowMs + limits.challengeTtlSeconds * 1000
  return {
    nonce,
    expires,
    bits: limits.challengeBits,
    mac: macOf(secret, linkId, nonce, expires, limits.challengeBits),
  }
}

function leadingZeroBits(bytes: Uint8Array): number {
  let n = 0
  for (const b of bytes) {
    if (b === 0) {
      n += 8
      continue
    }
    n += Math.clz32(b) - 24
    break
  }
  return n
}

/** Find a solution (what the browser does; also used by tests). */
export function solveChallenge(c: Challenge): string {
  for (let i = 0; ; i++) {
    const s = String(i)
    if (leadingZeroBits(sha256(utf8(`${c.nonce}:${s}`))) >= c.bits) return s
  }
}

/** Verify signature, expiry and the work. */
export function verifyChallenge(
  secret: string,
  linkId: string,
  c: Challenge,
  solution: string,
  nowMs: number,
): boolean {
  if (nowMs > c.expires) return false
  if (!constantTimeEqual(c.mac, macOf(secret, linkId, c.nonce, c.expires, c.bits))) return false
  return leadingZeroBits(sha256(utf8(`${c.nonce}:${solution}`))) >= c.bits
}
