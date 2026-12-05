/**
 * PLAT-1047 — device key isolation. A synthetic marker stands in for key material, so the
 * exclusion is proved without ever handling a real key.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PRIVATE_KEY_FIELDS,
  PUBLIC_IDENTITY_FIELDS,
  carriesPrivateKey,
  containsMarker,
  leaksPrivateKey,
  publicIdentity,
} from './contracts/platform-identity-isolation'

const identity = readFileSync(
  new URL('../../../packages/core/src/identity-crypto.ts', import.meta.url),
  'utf8',
)
const shippedTest = readFileSync(
  new URL('../../../apps/web/tests/identity-key-isolation-api.test.ts', import.meta.url),
  'utf8',
)

const MARKER = 'SYNTHETIC-PRIV-MARKER-API'

describe('the field names are the shipped ones', () => {
  it('private and public halves', () => {
    expect(identity).toContain('privateKey: string')
    expect(identity).toContain('publicKey: string')
    expect(PRIVATE_KEY_FIELDS).toContain('privateKey')
    expect(PUBLIC_IDENTITY_FIELDS).toContain('publicKey')
    expect(PUBLIC_IDENTITY_FIELDS).not.toContain('privateKey')
  })

  it('the shipped suite uses a synthetic marker, not a real key', () => {
    expect(shippedTest).toContain(MARKER)
    expect(shippedTest.toLowerCase()).toContain('marker')
  })
})

describe('the marker proves the exclusion (rule 1)', () => {
  it('detects the marker in a payload', () => {
    expect(containsMarker(`{"privateKey":"${MARKER}"}`, MARKER)).toBe(true)
    expect(containsMarker('{"publicKey":"abc"}', MARKER)).toBe(false)
    expect(containsMarker('anything', '')).toBe(false)
  })

  it('a backup or identity payload carrying the marker leaks (rules 2-3)', () => {
    expect(leaksPrivateKey(`{"devices":[{"privateKey":"${MARKER}"}]}`, MARKER)).toBe(true)
    expect(leaksPrivateKey('{"deviceId":"d1","publicKey":"abc"}', MARKER)).toBe(false)
  })
})

describe('the public projection keeps only the public half (rule 3)', () => {
  it('drops every private field', () => {
    const record = {
      deviceId: 'd1',
      publicKey: 'pub',
      fingerprint: 'fp',
      createdAt: 'now',
      privateKey: MARKER,
    }
    const projected = publicIdentity(record)
    expect(projected).toEqual({
      deviceId: 'd1',
      publicKey: 'pub',
      fingerprint: 'fp',
      createdAt: 'now',
    })
    expect(leaksPrivateKey(JSON.stringify(projected), MARKER)).toBe(false)
  })

  it('recognises a record that carries key material', () => {
    expect(carriesPrivateKey({ privateKey: 'x' })).toBe(true)
    expect(carriesPrivateKey({ publicKey: 'x' })).toBe(false)
  })
})
