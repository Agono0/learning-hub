/**
 * Error catalog for local sync sessions (spec 26-local-sync LSYN-009).
 *
 * One name per failure, everywhere: sessions reuse the channel transport codes and the wire
 * codes, and add the pairing and platform codes listed here (rule 2). UI copy keys off the
 * code, never off message text (rule 5), and raw codes stay out of the UI strings (LSYN-070
 * rule 3); the UI asks this module for the stage a code belongs to and shows plain words.
 *
 * Retryability (rule 3): the transport's attempt-level retries (network, timeout, 5xx) are
 * unchanged. At the session level, a failure retries only per {@link retryPolicyFor}: LAN
 * sessions never auto-retry except `peer_left`, which may retry once after a fresh resolve of
 * the peer's address. Merge-stage failures never auto-retry (LSYN-037 rule 3); they surface
 * through the merge adapter with stage `merge`, so the stage check below never returns
 * `merge` for a wire code.
 */
import type { TransportErrorCode } from '../share-channels/transport'
import { isWireErrorCode, type WireErrorCode } from './protocol'

/** Local additions on top of the transport and wire codes (LSYN-009 rule 2). Closed set. */
export const LOCAL_SYNC_ERROR_CODES = [
  'pair_revoked',
  'already_active',
  'encryption',
  'permission_denied',
  'peer_left',
  'unsupported_version',
  'transport_unavailable',
  'abandoned',
] as const

export type LocalSyncErrorCode = (typeof LOCAL_SYNC_ERROR_CODES)[number]

/** Every code a local session can fail with: transport, wire, and the local additions. */
export type LocalSessionErrorCode = TransportErrorCode | WireErrorCode | LocalSyncErrorCode

export function isLocalSyncErrorCode(value: unknown): value is LocalSyncErrorCode {
  return typeof value === 'string' && (LOCAL_SYNC_ERROR_CODES as readonly string[]).includes(value)
}

const TRANSPORT_CODES: readonly TransportErrorCode[] = [
  'network',
  'http',
  'invalid-manifest',
  'checksum-mismatch',
  'unauthorized',
  'not-found',
  'timeout',
  'host-refused',
  'too-large',
]

export function isLocalSessionErrorCode(value: unknown): value is LocalSessionErrorCode {
  return (
    isLocalSyncErrorCode(value) ||
    isWireErrorCode(value) ||
    (typeof value === 'string' && TRANSPORT_CODES.includes(value as TransportErrorCode))
  )
}

/**
 * Session-level retry policy for a failure code (LSYN-009 rule 3):
 * - `retry`: worth an automatic retry with backoff (`network`, `timeout`).
 * - `after-resolve`: retry only after re-resolving the peer (`peer_left` moved addresses).
 * - `never`: no automatic retry; the user or a new session decides.
 *
 * `http` is `never` here on purpose: the transport already retried 5xx inside the session;
 * a session-level retry of a failed exchange needs a fresh manifest, not a blind repeat.
 */
export type SessionRetryPolicy = 'retry' | 'after-resolve' | 'never'

export function retryPolicyFor(code: LocalSessionErrorCode): SessionRetryPolicy {
  if (code === 'network' || code === 'timeout') return 'retry'
  if (code === 'peer_left') return 'after-resolve'
  return 'never'
}

/**
 * The stage a failure belongs to, in the plain words the UI uses (LSYN-037 rule 2). `merge`
 * is intentionally unreachable from codes: merge-stage failures are reported by the merge
 * adapter itself, which owns the stage, so a caller can never mistake a wire failure for a
 * merge failure and offer a retry the spec forbids (LSYN-037 rule 3).
 */
export type SessionFailureStage = 'connect' | 'authenticate' | 'transfer' | 'merge'

export function failureStageFor(code: LocalSessionErrorCode): SessionFailureStage {
  switch (code) {
    case 'unauthorized':
    case 'bad_auth':
    case 'pair_revoked':
    case 'permission_denied':
    case 'encryption':
      return 'authenticate'
    case 'network':
    case 'timeout':
    case 'http':
    case 'host-refused':
    case 'transport_unavailable':
    case 'peer_left':
    case 'unsupported_version':
    case 'version_mismatch':
    case 'already_active':
    case 'busy':
      return 'connect'
    default:
      return 'transfer'
  }
}
