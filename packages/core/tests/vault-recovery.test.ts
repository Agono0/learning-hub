import { describe, expect, it } from 'vitest'
import {
  CROCKFORD,
  RECOVERY_KEY_BYTES,
  RecoveryKeyError,
  decodeCrockford,
  encodeCrockford,
  formatRecoveryKey,
  generateRecoveryKey,
  normalizeRecoveryInput,
  parseRecoveryKey,
} from '../src/private-vault'

function codeOf(fn: () => unknown): string {
  try {
    fn()
    return 'no error'
  } catch (e) {
    return e instanceof RecoveryKeyError ? e.code : String(e)
  }
}

describe('recovery key format (ENC-060)', () => {
  it('uses the Crockford alphabet without I, L, O and U', () => {
    expect(CROCKFORD).toHaveLength(32)
    for (const bad of 'ILOU') expect(CROCKFORD.includes(bad)).toBe(false)
  })

  it('is 20 bytes shown as 5 groups of 8', () => {
    const k = generateRecoveryKey()
    expect(k.raw).toHaveLength(RECOVERY_KEY_BYTES)
    const groups = k.display.split('-')
    expect(groups).toHaveLength(5)
    for (const g of groups) expect(g).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/)
  })

  it('round-trips the raw bytes through the display string', () => {
    for (let i = 0; i < 50; i++) {
      const k = generateRecoveryKey()
      expect(Array.from(parseRecoveryKey(k.display))).toEqual(Array.from(k.raw))
    }
  })

  it('draws a different key every time', () => {
    const seen = new Set(Array.from({ length: 30 }, () => generateRecoveryKey().display))
    expect(seen.size).toBe(30)
  })

  it('accepts lower case, spaces and look-alike letters', () => {
    const raw = new Uint8Array(20).fill(7)
    const shown = formatRecoveryKey(raw)
    expect(Array.from(parseRecoveryKey(shown.toLowerCase().replace(/-/g, ' ')))).toEqual(
      Array.from(raw),
    )
    expect(normalizeRecoveryInput('o1Il')).toBe('0111')
  })

  it('refuses a typo before any derivation (bad check)', () => {
    const shown = formatRecoveryKey(new Uint8Array(20).fill(9)).split('')
    const i = shown.findIndex((c) => c !== '-')
    shown[i] = shown[i] === '0' ? '1' : '0'
    expect(codeOf(() => parseRecoveryKey(shown.join('')))).toBe('bad_check')
  })

  it('refuses a wrong length and a letter outside the alphabet', () => {
    expect(codeOf(() => parseRecoveryKey('ABCD'))).toBe('bad_length')
    const flat = formatRecoveryKey(new Uint8Array(20)).replace(/-/g, '')
    expect(codeOf(() => parseRecoveryKey('U' + flat.slice(1)))).toBe('bad_character')
  })

  it('refuses an over-long or short key as a length fault, not a typo', () => {
    const flat = formatRecoveryKey(new Uint8Array(20)).replace(/-/g, '')
    expect(flat).toHaveLength(40)
    expect(codeOf(() => parseRecoveryKey(flat + '0'))).toBe('bad_length')
    expect(codeOf(() => parseRecoveryKey(flat.slice(0, 39)))).toBe('bad_length')
  })

  it('refuses to format raw bytes that are not the key length', () => {
    expect(codeOf(() => formatRecoveryKey(new Uint8Array(19)))).toBe('bad_length')
    expect(codeOf(() => formatRecoveryKey(new Uint8Array(21)))).toBe('bad_length')
    expect(codeOf(() => formatRecoveryKey(new Uint8Array(0)))).toBe('bad_length')
  })

  it('encodes known vectors', () => {
    expect(encodeCrockford(new Uint8Array([0]))).toBe('00')
    expect(encodeCrockford(new Uint8Array([255, 255, 255, 255, 255]))).toBe('ZZZZZZZZ')
    expect(Array.from(decodeCrockford('ZZZZZZZZ'))).toEqual([255, 255, 255, 255, 255])
  })
})
