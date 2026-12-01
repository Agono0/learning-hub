/**
 * Learning HUB: TOTP secrets and code generation for vault items (ENC-070).
 * Secrets are base32 text validated on save. Codes are computed on the device
 * from the time step, with HMAC-SHA1 by default and HMAC-SHA256 when the
 * issuer needs it. A code is never logged and never copied on its own.
 */
import { hmacSha256 } from '../crypto-sync'

export type TotpAlgorithm = 'SHA1' | 'SHA256'

export interface TotpParams {
  algorithm: TotpAlgorithm
  digits: 6 | 8
  periodSeconds: number
}

export const DEFAULT_TOTP: TotpParams = { algorithm: 'SHA1', digits: 6, periodSeconds: 30 }

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export type TotpSecretResult =
  { ok: true; bytes: Uint8Array } | { ok: false; error: 'invalid_totp_secret' }

/** Decodes base32 text. Spaces, dashes and case are ignored; padding is optional. */
export function decodeTotpSecret(text: string): TotpSecretResult {
  const clean = text.replace(/[\s-]/g, '').replace(/=+$/, '').toUpperCase()
  if (clean.length < 8 || !/^[A-Z2-7]+$/.test(clean))
    return { ok: false, error: 'invalid_totp_secret' }
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return out.length === 0
    ? { ok: false, error: 'invalid_totp_secret' }
    : { ok: true, bytes: Uint8Array.from(out) }
}

function rotl(x: number, n: number): number {
  return ((x << n) | (x >>> (32 - n))) >>> 0
}

/** SHA-1, needed only because common TOTP issuers default to it. Not used for integrity. */
export function sha1(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8
  const padded = new Uint8Array(((data.length + 9 + 63) >> 6) << 6)
  padded.set(data)
  padded[data.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000))
  view.setUint32(padded.length - 4, bitLen >>> 0)
  let h0 = 0x67452301
  let h1 = 0xefcdab89
  let h2 = 0x98badcfe
  let h3 = 0x10325476
  let h4 = 0xc3d2e1f0
  const w = new Uint32Array(80)
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(off + i * 4)
    for (let i = 16; i < 80; i += 1) w[i] = rotl(w[i - 3]! ^ w[i - 8]! ^ w[i - 14]! ^ w[i - 16]!, 1)
    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    for (let i = 0; i < 80; i += 1) {
      let f: number
      let k: number
      if (i < 20) {
        f = (b & c) | (~b & d)
        k = 0x5a827999
      } else if (i < 40) {
        f = b ^ c ^ d
        k = 0x6ed9eba1
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d)
        k = 0x8f1bbcdc
      } else {
        f = b ^ c ^ d
        k = 0xca62c1d6
      }
      const t = (rotl(a, 5) + (f >>> 0) + e + k + w[i]!) >>> 0
      e = d
      d = c
      c = rotl(b, 30)
      b = a
      a = t
    }
    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
  }
  const out = new Uint8Array(20)
  const ov = new DataView(out.buffer)
  ;[h0, h1, h2, h3, h4].forEach((h, i) => ov.setUint32(i * 4, h))
  return out
}

export function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  const block = 64
  let k = key
  if (k.length > block) k = sha1(k)
  const ipad = new Uint8Array(block).fill(0x36)
  const opad = new Uint8Array(block).fill(0x5c)
  for (let i = 0; i < k.length; i += 1) {
    ipad[i]! ^= k[i]!
    opad[i]! ^= k[i]!
  }
  const inner = sha1(Uint8Array.from([...ipad, ...message]))
  return sha1(Uint8Array.from([...opad, ...inner]))
}

/** The time step for an instant. */
export function timeStep(nowMs: number, periodSeconds = 30): number {
  return Math.floor(nowMs / 1000 / periodSeconds)
}

/** Seconds left in the current step, from the device clock, not from a ticking timer. */
export function secondsRemaining(nowMs: number, periodSeconds = 30): number {
  const elapsed = (nowMs / 1000) % periodSeconds
  return Math.ceil(periodSeconds - elapsed)
}

/** The next instant the code changes, so the UI recomputes at the boundary. */
export function nextBoundaryMs(nowMs: number, periodSeconds = 30): number {
  return (timeStep(nowMs, periodSeconds) + 1) * periodSeconds * 1000
}

/** One code for one step. */
export function totpCode(
  secret: Uint8Array,
  step: number,
  params: TotpParams = DEFAULT_TOTP,
): string {
  const msg = new Uint8Array(8)
  const dv = new DataView(msg.buffer)
  dv.setUint32(0, Math.floor(step / 0x100000000))
  dv.setUint32(4, step >>> 0)
  const mac = params.algorithm === 'SHA256' ? hmacSha256(secret, msg) : hmacSha1(secret, msg)
  const off = mac[mac.length - 1]! & 0x0f
  const bin =
    ((mac[off]! & 0x7f) << 24) | (mac[off + 1]! << 16) | (mac[off + 2]! << 8) | mac[off + 3]!
  return String(bin % 10 ** params.digits).padStart(params.digits, '0')
}

export type ClockStatus = 'synchronized' | 'unsynchronized' | 'unknown'

/** Warns only when the platform says the clock is off. Says nothing when it cannot tell. */
export function clockWarning(status: ClockStatus): boolean {
  return status === 'unsynchronized'
}

/** A code stays masked until the item is opened, so the list never shows it. */
export function displayCode(code: string, opened: boolean): string {
  return opened ? code : '•'.repeat(code.length)
}

/** Fields the access log may carry for a TOTP view. The code is never one of them. */
export function accessLogFieldsForCode(): readonly string[] {
  return ['item_id', 'action']
}

/** Parses an `otpauth://totp/` URI into a secret and parameters. */
export function parseOtpauth(
  uri: string,
): { secret: string; params: TotpParams; label: string } | null {
  let u: URL
  try {
    u = new URL(uri)
  } catch {
    return null
  }
  if (u.protocol !== 'otpauth:' || u.hostname !== 'totp') return null
  const secret = u.searchParams.get('secret')
  if (!secret) return null
  const algo = (u.searchParams.get('algorithm') ?? 'SHA1').toUpperCase()
  if (algo !== 'SHA1' && algo !== 'SHA256') return null
  const digits = Number(u.searchParams.get('digits') ?? 6)
  if (digits !== 6 && digits !== 8) return null
  const period = Number(u.searchParams.get('period') ?? 30)
  if (!Number.isInteger(period) || period < 15 || period > 120) return null
  return {
    secret,
    params: { algorithm: algo, digits, periodSeconds: period },
    label: decodeURIComponent(u.pathname.replace(/^\//, '')),
  }
}

/** Convenience for tests and callers that hold the secret as text. */
export function totpFromText(
  secretText: string,
  nowMs: number,
  params: TotpParams = DEFAULT_TOTP,
): string | null {
  const s = decodeTotpSecret(secretText)
  return s.ok ? totpCode(s.bytes, timeStep(nowMs, params.periodSeconds), params) : null
}
