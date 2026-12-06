/**
 * Inbound webhooks (WHK-007; spec 14.6): a workspace accepts a call from another service,
 * verifies it, and turns it into one `webhook.received` event a rule can act on. The endpoint
 * never writes product data itself and never tells the sender what the rules did.
 *
 * Two verification schemes, chosen by the owner at creation (rule 1):
 * - `path`: the unguessable path token is the whole credential. Simple senders use this.
 * - `signature`: the sender also signs the body with the endpoint secret, the same canonical
 *   string and HMAC the outgoing deliveries use, so one scheme covers both directions. The
 *   timestamp window is the shared `SIGNED_REQUEST_WINDOW_MS`, so a replay is refused.
 *
 * Storage (hash of the token, sealed secret) lives in the db repo; this module is pure.
 */
import { sha256Hex, toBase64Url } from '../crypto-sync'
import { INVALID_JSON_MESSAGE } from '../platform-server/http'
import { verifyDelivery, WEBHOOK_HEADERS } from './sign'

export class InboundWebhookError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'InboundWebhookError'
  }
}

export type InboundScheme = 'path' | 'signature'

/** A path token: 24 random bytes, base64url, prefixed so a leak scanner can spot it. */
export function generatePathToken(random: (n: number) => Uint8Array = defaultRandom): string {
  return `whin_${toBase64Url(random(24))}`
}

/** Only the hash is stored; the token itself is shown once at creation and rotation. */
export function hashPathToken(token: string): string {
  return sha256Hex(token)
}

/**
 * The flood control's key for a caller the install can identify: the address, through the same
 * one-way hash the path token uses, so the tracker's map holds no address and no token.
 */
export function hashCallerAddress(address: string): string {
  return sha256Hex(address)
}

/** Largest inbound body accepted (rule 3): read through the bounded request reader. */
export const INBOUND_MAX_BODY_BYTES = 64 * 1024

/** Header a sender uses to make a retry safe (rule 6). */
export const IDEMPOTENCY_HEADER = 'idempotency-key'

export const INBOUND_LIMITS = { endpointsPerWorkspace: 20, labelChars: 200 } as const

function defaultRandom(n: number): Uint8Array {
  const out = new Uint8Array(n)
  globalThis.crypto.getRandomValues(out)
  return out
}

export function validateLabel(raw: string): string {
  const label = raw.trim()
  if (label.length === 0) throw new InboundWebhookError('label_empty', 'Name the endpoint')
  if (label.length > INBOUND_LIMITS.labelChars)
    throw new InboundWebhookError('label_long', 'That name is too long')
  return label
}

export type InboundVerify =
  { ok: true } | { ok: false; code: 'bad_signature' | 'stale' | 'bad_timestamp' }

/**
 * Verify one accepted call (rule 2). Under the `path` scheme the token lookup already
 * proved the caller; under `signature` the headers are checked with the same constant-time
 * comparison and window as an outgoing delivery, so a replay inside the window is refused.
 */
export function verifyInboundCall(args: {
  scheme: InboundScheme
  secrets: readonly string[]
  body: string
  host: string
  pathAndQuery: string
  timestampHeader: string | null
  signatureHeader: string | null
  now: number
}): InboundVerify {
  if (args.scheme === 'path') return { ok: true }
  if (!args.timestampHeader || !args.signatureHeader) return { ok: false, code: 'bad_signature' }
  const res = verifyDelivery({
    secrets: args.secrets,
    body: args.body,
    host: args.host,
    pathAndQuery: args.pathAndQuery,
    timestampHeader: args.timestampHeader,
    signatureHeader: args.signatureHeader,
    now: args.now,
  })
  if (res.ok) return { ok: true }
  const code =
    res.reason === 'bad-signature'
      ? 'bad_signature'
      : res.reason === 'bad-timestamp'
        ? 'bad_timestamp'
        : 'stale'
  return { ok: false, code }
}

/** The headers a `signature` sender must compute, re-exported so docs and tests use one list. */
export const INBOUND_SIGNATURE_HEADERS = {
  timestamp: WEBHOOK_HEADERS.timestamp,
  signature: WEBHOOK_HEADERS.signature,
} as const

/**
 * The one event a call produces (rule 4): the endpoint id, the arrival time and the parsed
 * payload. A rule's trigger filter matches on the payload's fields.
 */
export interface WebhookReceivedPayload {
  endpointId: string
  receivedAt: number
  payload: unknown
}

/** Parse the bounded body text (rule 5): a bad body is a machine code, never a stack trace. */
export function parseInboundBody(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new InboundWebhookError('bad_json', INVALID_JSON_MESSAGE)
  }
}

/**
 * Flood control for the public inbound address (WHK-007 rule 7). Two windows, both counted per
 * process: one per caller key, so one caller cannot flood an endpoint into costing the workspace its
 * whole budget, and one overall, so a flood spread over many callers still stops.
 *
 * The caller key has to be something the caller cannot choose, or the per-key window bounds only
 * somebody who is not trying. The route passes {@link hashCallerAddress} of the client address where
 * the install can tell callers apart (a trusted proxy in front, `LH_TRUSTED_PROXIES`), and otherwise
 * the path token - which the caller chooses, so a caller who rotates tokens has only the overall
 * window against them. That window is therefore the real budget: `overallPerMinute` calls a minute
 * for the whole process, exhaustible by anyone who can reach the address. It is a known limit, not a
 * solved one; a per-caller limit in front of the app is what would fix it.
 *
 * Both keys are hashes, never a token and never an address: this map is never a set of credentials
 * and never a record of who called.
 *
 * Pure and clock-injected, like the form rate limiter: the route owns the single tracker and
 * passes `Date.now()`.
 */
export const INBOUND_RATE = {
  /** Per endpoint token, per minute. [unverified] */
  perTokenPerMinute: 120,
  /** Per process, across every token, per minute. [unverified] */
  overallPerMinute: 600,
} as const

export type InboundRateVerdict = 'allow' | 'refuse'

const RATE_WINDOW_MS = 60_000

export function createInboundRateTracker(
  limits: { perTokenPerMinute: number; overallPerMinute: number } = INBOUND_RATE,
) {
  const perToken = new Map<string, number[]>()
  let overall: number[] = []
  const recent = (times: number[], nowMs: number) => times.filter((t) => nowMs - t < RATE_WINDOW_MS)
  /**
   * The key is a value the caller chooses (a token that may not exist), so the map must not grow
   * with every distinct one. Once it holds more than this many keys, a call first drops every key
   * whose window has emptied. A key with live calls stays, so a real endpoint's count is exact.
   */
  const SWEEP_ABOVE = 1_024
  const sweep = (nowMs: number) => {
    for (const [key, times] of perToken) {
      if (!times.some((t) => nowMs - t < RATE_WINDOW_MS)) perToken.delete(key)
    }
  }
  return {
    /** How many token keys are held (a test seam and a leak gauge). */
    size(): number {
      return perToken.size
    },
    /**
     * Decide and record one call. A refused call is not recorded, so a flood cannot keep the
     * window full by refusing forever; only accepted calls count against the minute.
     */
    check(callerKey: string, nowMs: number): InboundRateVerdict {
      overall = recent(overall, nowMs)
      if (perToken.size > SWEEP_ABOVE) sweep(nowMs)
      const mine = recent(perToken.get(callerKey) ?? [], nowMs)
      if (overall.length >= limits.overallPerMinute || mine.length >= limits.perTokenPerMinute) {
        // A refusal records nothing, and a key with nothing in its window is not kept.
        if (mine.length === 0) perToken.delete(callerKey)
        else perToken.set(callerKey, mine)
        return 'refuse'
      }
      mine.push(nowMs)
      perToken.set(callerKey, mine)
      overall.push(nowMs)
      return 'allow'
    },
  }
}
