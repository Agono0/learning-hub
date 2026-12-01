/**
 * Error catalog for local sync sessions (spec 26-local-sync LSYN-009): every code has a
 * retry policy and a UI stage, and no wire code claims the merge stage (LSYN-037 rule 3).
 */
import { describe, expect, it } from 'vitest'

import {
  failureStageFor,
  isLocalSessionErrorCode,
  isLocalSyncErrorCode,
  LOCAL_SYNC_ERROR_CODES,
  retryPolicyFor,
  type LocalSessionErrorCode,
} from '../src/local-sync/errors'
import { WIRE_ERROR_CODES } from '../src/local-sync/protocol'

const TRANSPORT_CODES: LocalSessionErrorCode[] = [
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

describe('local sync error catalog', () => {
  it('lists exactly the local additions from LSYN-009 rule 2', () => {
    expect([...LOCAL_SYNC_ERROR_CODES].sort()).toEqual(
      [
        'abandoned',
        'already_active',
        'encryption',
        'pair_revoked',
        'peer_left',
        'permission_denied',
        'transport_unavailable',
        'unsupported_version',
      ].sort(),
    )
  })

  it('recognizes transport, wire and local codes as session codes', () => {
    for (const code of [...TRANSPORT_CODES, ...WIRE_ERROR_CODES, ...LOCAL_SYNC_ERROR_CODES]) {
      expect(isLocalSessionErrorCode(code), code).toBe(true)
    }
    expect(isLocalSyncErrorCode('network')).toBe(false)
    expect(isLocalSyncErrorCode('pair_revoked')).toBe(true)
    expect(isLocalSessionErrorCode('invented-code')).toBe(false)
  })

  it('gives every code a retry policy and a non-merge stage', () => {
    const all: LocalSessionErrorCode[] = [
      ...TRANSPORT_CODES,
      ...WIRE_ERROR_CODES,
      ...LOCAL_SYNC_ERROR_CODES,
    ]
    for (const code of all) {
      expect(['retry', 'after-resolve', 'never'], code).toContain(retryPolicyFor(code))
      // Merge-stage failures come from the merge adapter itself, never from a code.
      expect(failureStageFor(code), code).not.toBe('merge')
    }
  })

  it('retries only network and timeout, and peer_left after a fresh resolve (rule 3)', () => {
    expect(retryPolicyFor('network')).toBe('retry')
    expect(retryPolicyFor('timeout')).toBe('retry')
    expect(retryPolicyFor('peer_left')).toBe('after-resolve')
    for (const code of ['http', 'host-refused', 'too-large', 'already_active', 'abandoned']) {
      expect(retryPolicyFor(code as LocalSessionErrorCode), code).toBe('never')
    }
  })

  it('maps codes to the plain-word stages the UI shows (LSYN-037 rule 2)', () => {
    expect(failureStageFor('network')).toBe('connect')
    expect(failureStageFor('timeout')).toBe('connect')
    expect(failureStageFor('transport_unavailable')).toBe('connect')
    expect(failureStageFor('unsupported_version')).toBe('connect')
    expect(failureStageFor('unauthorized')).toBe('authenticate')
    expect(failureStageFor('bad_auth')).toBe('authenticate')
    expect(failureStageFor('pair_revoked')).toBe('authenticate')
    expect(failureStageFor('encryption')).toBe('authenticate')
    expect(failureStageFor('invalid-manifest')).toBe('transfer')
    expect(failureStageFor('checksum-mismatch')).toBe('transfer')
    expect(failureStageFor('bad_chunk')).toBe('transfer')
    expect(failureStageFor('abandoned')).toBe('transfer')
  })
})
