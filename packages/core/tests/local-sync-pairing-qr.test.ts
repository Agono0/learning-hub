/**
 * QR pairing payload (spec 26 DISC-033).
 *
 * The QR carries the same commitment as the typed code plus advisory transport hints, so a scan
 * pairs without typing. It is a display of that short commitment, not a data channel: no user
 * content, no device ids, no key material. Expiry, attempts and locking stay with the pairing
 * session (DISC-032), so a stale QR fails as expired exactly like a stale code.
 */
import { describe, expect, it } from 'vitest'
import {
  PAIRING_QR_MAX_LENGTH,
  encodePairingQr,
  parsePairingQr,
} from '../src/local-sync/pairing-qr'
import { normalizePairingCode } from '../src/local-sync/pairing'

const CODE = 'ABCD2345'

describe('encode and parse', () => {
  it('round-trips the commitment, the instance and the hints', () => {
    const text = encodePairingQr({ instance: 'Kitchen tablet', hints: ['lan', 'ble'], code: CODE })
    expect(text.startsWith('lhub-pair:v1:')).toBe(true)
    expect(parsePairingQr(text)).toEqual({
      ok: true,
      payload: { instance: 'Kitchen tablet', hints: ['lan', 'ble'], commitment: CODE },
    })
  })

  it('carries a commitment the pairing session accepts as a typed code', () => {
    const text = encodePairingQr({ instance: 'Kitchen tablet', hints: ['lan'], code: CODE })
    const parsed = parsePairingQr(text)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(normalizePairingCode(parsed.payload.commitment)).toBe(CODE)
  })

  it('carries nothing else: three fields, no user content, no device id, no key material', () => {
    const text = encodePairingQr({ instance: 'Kitchen tablet', hints: ['lan'], code: CODE })
    const parsed = parsePairingQr(text)
    expect(parsed.ok).toBe(true)
    if (parsed.ok)
      expect(Object.keys(parsed.payload).sort()).toEqual(['commitment', 'hints', 'instance'])
  })

  it('stays short enough to scan', () => {
    const text = encodePairingQr({
      instance: 'x'.repeat(40),
      hints: ['lan', 'ble', 'wifi_direct'],
      code: CODE,
    })
    expect(text.length).toBeLessThanOrEqual(PAIRING_QR_MAX_LENGTH)
  })
})

describe('what it refuses', () => {
  it('refuses another scheme or a payload that is not a URI at all', () => {
    expect(parsePairingQr('https://example.com/pair')).toEqual({ ok: false, reason: 'malformed' })
    expect(parsePairingQr('')).toEqual({ ok: false, reason: 'malformed' })
    expect(parsePairingQr('lhub-pair')).toEqual({ ok: false, reason: 'malformed' })
  })

  it('refuses a version it does not know', () => {
    const text = encodePairingQr({ instance: 'Kitchen tablet', hints: ['lan'], code: CODE })
    expect(parsePairingQr(text.replace(':v1:', ':v9:'))).toEqual({
      ok: false,
      reason: 'unsupported_version',
    })
  })

  it('refuses a commitment that is not a valid code', () => {
    expect(parsePairingQr('lhub-pair:v1:Kitchen:lan:TOO-SHORT')).toEqual({
      ok: false,
      reason: 'malformed',
    })
    expect(parsePairingQr('lhub-pair:v1:Kitchen:lan:ABCDEFG0')).toEqual({
      ok: false,
      reason: 'malformed',
    })
  })

  it('refuses an instance name with control characters', () => {
    expect(parsePairingQr('lhub-pair:v1:Kit\u0000chen:lan:ABCD2345')).toEqual({
      ok: false,
      reason: 'unsafe',
    })
  })

  it('refuses to encode a bad code or an unknown hint', () => {
    expect(() => encodePairingQr({ instance: 'Kitchen', hints: ['lan'], code: 'nope' })).toThrow()
    expect(() =>
      encodePairingQr({ instance: 'Kitchen', hints: ['carrier_pigeon' as never], code: CODE }),
    ).toThrow()
    expect(() => encodePairingQr({ instance: '', hints: ['lan'], code: CODE })).toThrow()
  })
})

describe('transport hints are advisory', () => {
  it('keeps the hints it knows and drops the rest instead of failing the scan', () => {
    const parsed = parsePairingQr('lhub-pair:v1:Kitchen:lan,carrier_pigeon,ble:ABCD2345')
    expect(parsed).toEqual({
      ok: true,
      payload: { instance: 'Kitchen', hints: ['lan', 'ble'], commitment: 'ABCD2345' },
    })
  })

  it('still parses with no usable hint left', () => {
    const parsed = parsePairingQr('lhub-pair:v1:Kitchen:carrier_pigeon:ABCD2345')
    expect(parsed).toEqual({
      ok: true,
      payload: { instance: 'Kitchen', hints: [], commitment: 'ABCD2345' },
    })
  })
})
