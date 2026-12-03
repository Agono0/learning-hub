import { describe, expect, it } from 'vitest'
import { toHex, utf8 } from '../src/crypto-sync'
import {
  clockWarning,
  decodeTotpSecret,
  displayCode,
  hmacSha1,
  nextBoundaryMs,
  parseOtpauth,
  secondsRemaining,
  sha1,
  timeStep,
  totpCode,
  totpFromText,
} from '../src/vault-items/totp'

// RFC 6238 appendix B seeds: ASCII "12345678901234567890" and its 32-byte SHA-256 form.
const SEED1 = utf8('12345678901234567890')
const SEED256 = utf8('12345678901234567890123456789012')

describe('sha1 and hmac-sha1', () => {
  it('matches the standard digests', () => {
    expect(toHex(sha1(utf8('abc')))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d')
    expect(toHex(sha1(utf8('')))).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709')
  })

  it('matches an RFC 2202 HMAC vector', () => {
    const key = Uint8Array.from({ length: 20 }, () => 0x0b)
    expect(toHex(hmacSha1(key, utf8('Hi There')))).toBe('b617318655057264e28bc0b6fb378c8ef146be00')
  })

  it('hashes a multi-block message', () => {
    expect(toHex(sha1(utf8('a'.repeat(1000))))).toBe('291e9a6c66994949b57ba5e650361e98fc36b1ba')
  })
})

describe('TOTP codes (ENC-070)', () => {
  it('matches RFC 6238 SHA-1 vectors with 8 digits', () => {
    const p = { algorithm: 'SHA1', digits: 8, periodSeconds: 30 } as const
    expect(totpCode(SEED1, timeStep(59_000), p)).toBe('94287082')
    expect(totpCode(SEED1, timeStep(1_111_111_109_000), p)).toBe('07081804')
    expect(totpCode(SEED1, timeStep(1_234_567_890_000), p)).toBe('89005924')
  })

  it('matches RFC 6238 SHA-256 vectors', () => {
    const p = { algorithm: 'SHA256', digits: 8, periodSeconds: 30 } as const
    expect(totpCode(SEED256, timeStep(59_000), p)).toBe('46119246')
    expect(totpCode(SEED256, timeStep(1_111_111_109_000), p)).toBe('68084774')
  })

  it('defaults to six digits', () => {
    expect(totpCode(SEED1, timeStep(59_000))).toBe('287082')
  })

  it('computes from base32 text', () => {
    // base32 of the ASCII seed
    expect(totpFromText('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59_000)).toBe('287082')
    expect(totpFromText('not base32!', 59_000)).toBeNull()
  })
})

describe('secret validation', () => {
  it('refuses invalid base32 with the named error', () => {
    expect(decodeTotpSecret('abc1')).toEqual({ ok: false, error: 'invalid_totp_secret' })
    expect(decodeTotpSecret('')).toEqual({ ok: false, error: 'invalid_totp_secret' })
    expect(decodeTotpSecret('JBSW')).toEqual({ ok: false, error: 'invalid_totp_secret' })
  })

  it('accepts spacing, dashes, case and padding', () => {
    const a = decodeTotpSecret('jbsw y3dp ehpk 3pxp')
    const b = decodeTotpSecret('JBSWY3DP-EHPK3PXP====')
    expect(a.ok && b.ok).toBe(true)
    if (a.ok && b.ok) expect(toHex(a.bytes)).toBe(toHex(b.bytes))
  })
})

describe('step timing', () => {
  it('counts down from the device clock', () => {
    expect(secondsRemaining(0)).toBe(30)
    expect(secondsRemaining(29_000)).toBe(1)
    expect(secondsRemaining(29_500)).toBe(1)
    expect(secondsRemaining(30_000)).toBe(30)
  })

  it('names the next boundary', () => {
    expect(nextBoundaryMs(1_000)).toBe(30_000)
    expect(nextBoundaryMs(30_000)).toBe(60_000)
    expect(nextBoundaryMs(1_000, 60)).toBe(60_000)
  })

  it('warns about the clock only when the platform says it is off', () => {
    expect(clockWarning('unsynchronized')).toBe(true)
    expect(clockWarning('synchronized')).toBe(false)
    expect(clockWarning('unknown')).toBe(false)
  })

  it('masks the code until the item is open', () => {
    expect(displayCode('123456', false)).toBe('••••••')
    expect(displayCode('123456', true)).toBe('123456')
  })
})

describe('otpauth URIs', () => {
  it('reads a full URI', () => {
    const r = parseOtpauth(
      'otpauth://totp/Example:ann%40example.com?secret=JBSWY3DPEHPK3PXP&algorithm=SHA256&digits=8&period=60',
    )
    expect(r).toEqual({
      secret: 'JBSWY3DPEHPK3PXP',
      params: { algorithm: 'SHA256', digits: 8, periodSeconds: 60 },
      label: 'Example:ann@example.com',
    })
  })

  it('refuses hotp, missing secrets and unsupported parameters', () => {
    expect(parseOtpauth('otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP')).toBeNull()
    expect(parseOtpauth('otpauth://totp/x')).toBeNull()
    expect(parseOtpauth('otpauth://totp/x?secret=JBSWY3DPEHPK3PXP&algorithm=MD5')).toBeNull()
    expect(parseOtpauth('otpauth://totp/x?secret=JBSWY3DPEHPK3PXP&digits=7')).toBeNull()
    expect(parseOtpauth('otpauth://totp/x?secret=JBSWY3DPEHPK3PXP&period=5')).toBeNull()
    expect(parseOtpauth('nonsense')).toBeNull()
  })
})
