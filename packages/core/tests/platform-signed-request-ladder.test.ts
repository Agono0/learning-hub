import { describe, expect, it } from 'vitest'
import {
  credentialRung,
  downgradesToAnonymous,
  identityFromRequest,
  isFresh,
  type CredentialState,
} from '../src/platform-signed-request-ladder'
import { SIGNED_REQUEST_WINDOW_MS } from '../src/identity-crypto'

const valid: CredentialState = {
  key: 'a2V5',
  ts: '1700000000000',
  sig: 'c2ln',
  shapeValid: true,
  fresh: true,
  verified: true,
  registered: true,
}

describe('PLAT-1003 signed request verification ladder', () => {
  it('rule 1: no credential headers is anonymous', () => {
    expect(credentialRung({ ...valid, key: null, ts: null, sig: null, registered: false })).toBe(
      'anonymous',
    )
  })

  it('rule 2: a garbage signature is 401, not anonymous', () => {
    expect(credentialRung({ ...valid, verified: false })).toBe(401)
    expect(credentialRung({ ...valid, shapeValid: false })).toBe(401)
    expect(credentialRung({ ...valid, fresh: false })).toBe(401)
  })

  it('rule 2: a partial credential set is 401, never a silent downgrade', () => {
    expect(credentialRung({ ...valid, sig: null })).toBe(401)
    expect(downgradesToAnonymous()).toBe(false)
  })

  it('acceptance 2: a valid but unregistered key is 403', () => {
    expect(credentialRung({ ...valid, registered: false })).toBe(403)
  })

  it('rule 4: a registered key resolves to its users row identity', () => {
    expect(credentialRung(valid)).toBe('registered')
    expect(identityFromRequest()).toBe(false)
  })

  it('rule 5: freshness uses core signing window in both directions', () => {
    const now = 1_700_000_000_000
    expect(isFresh(now, now)).toBe(true)
    expect(isFresh(now, now - SIGNED_REQUEST_WINDOW_MS)).toBe(true)
    expect(isFresh(now, now - SIGNED_REQUEST_WINDOW_MS - 1)).toBe(false)
    expect(isFresh(now, now + SIGNED_REQUEST_WINDOW_MS + 1)).toBe(false)
  })
})
