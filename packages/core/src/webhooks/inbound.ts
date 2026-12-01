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
    throw new InboundWebhookError('bad_json', 'Request body must be valid JSON')
  }
}
