/**
 * Signed publish and device attribution (spec 07.03 MKT-200).
 *
 * Every publish, update and unpublish is signed by the publishing device key, so the worker can say
 * who published something and refuse a change from another key. This module owns the parts that are
 * pure: the canonical string a signature covers, the freshness window, the nonce ledger, who may
 * change an item, the stored body digest and the one generic refusal a client sees.
 */
export const SIGNATURE_WINDOW_MS = 5 * 60 * 1000

export interface SignedRequest {
  method: string
  path: string
  /** Digest of the body, computed by the caller (the worker hashes the bytes it received). */
  bodyHash: string
  /** Epoch ms the client signed at. */
  timestamp: number
  nonce: string
}

/** Rule 1: the signature covers method, path, body digest, timestamp and nonce, in this order. */
export function canonicalRequest(request: SignedRequest): string {
  return [
    request.method.toUpperCase(),
    request.path,
    request.bodyHash,
    String(request.timestamp),
    request.nonce,
  ].join('\n')
}

/** Rule 1: a request older than five minutes is refused, and so is one dated in the future. */
export function isFresh(timestamp: number, now: number, windowMs = SIGNATURE_WINDOW_MS): boolean {
  if (!Number.isFinite(timestamp)) return false
  const age = now - timestamp
  return age <= windowMs && age >= -windowMs
}

/** Rule 1: a nonce may be used once; this records it and reports whether it was free. */
export function acceptNonce(seen: Set<string>, nonce: string): boolean {
  if (!nonce || seen.has(nonce)) return false
  seen.add(nonce)
  return true
}

export type PublishAction = 'publish' | 'update' | 'unpublish' | 'takedown'

export interface Attribution {
  /** The signing device key: the only author identity the server trusts (rule 2). */
  keyId: string
  /** A label the person chose. It is shown, never used as an identity. */
  displayName?: string
  revoked?: boolean
}

export type PublishRefusal =
  'stale' | 'replayed' | 'bad_signature' | 'wrong_key' | 'revoked_key' | 'unknown_item'

/**
 * Rule 6: one refusal message for every cause, so a client cannot probe which check failed. The
 * cause stays on the server for the log.
 */
export const PUBLISH_REFUSED = 'This request could not be accepted.'

export function refusalMessage(_cause: PublishRefusal): string {
  return PUBLISH_REFUSED
}

export interface ChangeCheck {
  action: PublishAction
  author: Attribution
  /** The key that signed this request. */
  signingKeyId: string
}

/** Rules 3 and 4: only the signing key changes its item; a revoked key cannot publish at all. */
export function mayChangeItem({ action, author, signingKeyId }: ChangeCheck): boolean {
  if (action === 'takedown') return true // the admin path is separate (MKT-205)
  if (author.revoked) return false
  return author.keyId === signingKeyId
}

/** Rule 5: the body digest is stored with the item so a later update can be checked against it. */
export function digestMatches(stored: string | null, incoming: string): boolean {
  return stored !== null && stored === incoming
}

/** Rule 7: the publish answer names the item and version so a person can quote them in a report. */
export interface PublishReceipt {
  itemId: string
  version: number
  bodyHash: string
}

export function receipt(itemId: string, version: number, bodyHash: string): PublishReceipt {
  return { itemId, version, bodyHash }
}
