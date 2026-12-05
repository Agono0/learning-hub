/**
 * Signing and verifying deliveries (WHK-002; spec 14.6).
 *
 * The signed string is the one `requestSigningPayload` already defines for worker
 * requests, so there is one canonical form for both directions. The signature is
 * HMAC-SHA256 over it, hex encoded. The receiver-facing `verifyDelivery` is the reference
 * implementation and the docs example is generated from the same code.
 */
import { constantTimeEqual, hmacSha256, sha256Hex, toHex, utf8 } from '../crypto-sync'
import { SIGNED_REQUEST_WINDOW_MS, requestSigningPayload } from '../identity-crypto'

export const WEBHOOK_HEADERS = {
  key: 'x-lh-key',
  timestamp: 'x-lh-ts',
  signature: 'x-lh-sig',
  deliveryId: 'x-lh-delivery',
  eventId: 'x-lh-event',
} as const

export interface SignInput {
  secret: string
  keyId: string
  /** The exact body text that will be sent. The signature covers these bytes. */
  body: string
  host: string
  pathAndQuery: string
  /** Milliseconds since epoch. */
  timestamp: number
}

/** Hex signature for a delivery. */
export function signDelivery(i: SignInput): string {
  const payload = requestSigningPayload({
    method: 'POST',
    host: i.host,
    pathAndQuery: i.pathAndQuery,
    timestamp: i.timestamp,
    bodySha256: sha256Hex(i.body),
  })
  return toHex(hmacSha256(utf8(i.secret), utf8(payload)))
}

/** Headers to send with a delivery. Never includes the secret. */
export function deliveryHeaders(
  i: SignInput,
  ids: { deliveryId: string; eventId: string },
): Record<string, string> {
  return {
    'content-type': 'application/json',
    [WEBHOOK_HEADERS.key]: i.keyId,
    [WEBHOOK_HEADERS.timestamp]: String(i.timestamp),
    [WEBHOOK_HEADERS.signature]: signDelivery(i),
    [WEBHOOK_HEADERS.deliveryId]: ids.deliveryId,
    [WEBHOOK_HEADERS.eventId]: ids.eventId,
  }
}

export type VerifyResult =
  { ok: true } | { ok: false; reason: 'stale' | 'bad-signature' | 'bad-timestamp' }

/**
 * Receiver-side check: reject a timestamp outside the window, then compare in constant
 * time against every secret the receiver still trusts (so a rotation overlap works).
 */
export function verifyDelivery(args: {
  secrets: readonly string[]
  body: string
  host: string
  pathAndQuery: string
  timestampHeader: string
  signatureHeader: string
  now: number
}): VerifyResult {
  const ts = Number(args.timestampHeader)
  if (!Number.isFinite(ts)) return { ok: false, reason: 'bad-timestamp' }
  if (Math.abs(args.now - ts) > SIGNED_REQUEST_WINDOW_MS) return { ok: false, reason: 'stale' }
  for (const secret of args.secrets) {
    const expected = signDelivery({
      secret,
      keyId: '',
      body: args.body,
      host: args.host,
      pathAndQuery: args.pathAndQuery,
      timestamp: ts,
    })
    if (constantTimeEqual(expected, args.signatureHeader)) return { ok: true }
  }
  return { ok: false, reason: 'bad-signature' }
}
