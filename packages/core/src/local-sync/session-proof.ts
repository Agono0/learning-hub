/**
 * The session proof (spec 26 LSYN-017 rule 2, DISC-031 rules 4 and 5).
 *
 * A listener answers only the paired peer, and the peer proves itself with a per-session token.
 * The token never travels: both devices derive it from the pair key they already share (the
 * passphrase `pair-key.ts` produces), keyed by the two stable device ids, so a prober without the
 * key cannot produce it and no route has to carry it in a request body.
 *
 * The derivation is symmetric: the two device ids are sorted before they enter the message, so
 * each side computes the same value from its own point of view. The session id is derived too,
 * from the same key, so the id a listener expects is not something a caller has to be told.
 */
import { hmacSha256 } from '../crypto-sync'

export interface SessionProof {
  /** The session id both sides compute; the listener expects exactly this. */
  sessionId: string
  /** The per-session proof header value (LSYN-017 rule 2). */
  token: string
}

const PROOF_LABEL = 'lh-local-session-v1'

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

/**
 * Derives the session id and token for one pair. `localDeviceId` and `peerDeviceId` may be given
 * in either order: the result is the same on both devices.
 */
export function deriveSessionProof(input: {
  /** The shared pair passphrase (never logged, never sent). */
  pairKey: string
  localDeviceId: string
  peerDeviceId: string
}): SessionProof {
  const key = new TextEncoder().encode(input.pairKey)
  if (key.length === 0) throw new Error('a pair key is required')
  const local = input.localDeviceId.trim()
  const peer = input.peerDeviceId.trim()
  if (!local || !peer) throw new Error('both device ids are required')
  if (local === peer) throw new Error('a session needs two different devices')
  const [first, second] = [local, peer].sort()
  const encoder = new TextEncoder()
  const base = `${PROOF_LABEL}\u0000${first}\u0000${second}`
  const sessionId = toHex(hmacSha256(key, encoder.encode(`${base}\u0000session-id`))).slice(0, 32)
  const token = toHex(hmacSha256(key, encoder.encode(`${base}\u0000token\u0000${sessionId}`)))
  return { sessionId, token }
}

/** Constant-time comparison of two proofs, so a wrong token cannot be found one byte at a time. */
export function sessionProofMatches(presented: string, expected: string): boolean {
  if (presented.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < presented.length; i++)
    diff |= presented.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}
