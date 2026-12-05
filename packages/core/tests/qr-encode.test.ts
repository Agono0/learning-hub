/** QRS-003: the encoder against a known vector and its limits. */
import { describe, expect, it } from 'vitest'
import { encodeQr, qrDescription, QR_MAX_BYTES } from '../src/capture'

/**
 * `https://example.com/` at level L: version 2, 25 modules, rows as hex bits. The vector is the
 * output of the `qrcode` npm package (mask 3) for the same text, which this encoder matches
 * module for module.
 */
const EXAMPLE_ROWS = [
  '1fd897f',
  '1040941',
  '1753f5d',
  '175ae5d',
  '175ef5d',
  '1049d41',
  '1fd557f',
  'a300',
  '1e5039d',
  '15a88a2',
  '1ec09f0',
  '1b13c0c',
  '14da2d7',
  'f96ff1',
  'c59516',
  '1509bf1',
  '64e3ff',
  '1d915',
  '1fcf157',
  '104d312',
  '17479fa',
  '1751edf',
  '175b8d6',
  '10582d4',
  '1fd14ff',
]

describe('encodeQr', () => {
  it('matches the known vector for a short link', () => {
    const q = encodeQr('https://example.com/')
    expect(q).not.toBeNull()
    expect(q?.version).toBe(2)
    expect(q?.size).toBe(25)
    const rows = q?.modules.map((r) =>
      parseInt(r.map((v) => (v ? '1' : '0')).join(''), 2).toString(16),
    )
    expect(rows).toEqual(EXAMPLE_ROWS)
  })
  it('has the three finder patterns', () => {
    const q = encodeQr('https://example.com/')!
    for (const [r, c] of [
      [0, 0],
      [0, q.size - 7],
      [q.size - 7, 0],
    ] as const) {
      expect(q.modules[r]![c]).toBe(true)
      expect(q.modules[r + 3]![c + 3]).toBe(true)
      expect(q.modules[r + 1]![c + 1]).toBe(false)
    }
  })
  it('says its size and level', () => {
    expect(qrDescription(encodeQr('https://example.com/')!)).toContain('25 by 25')
    expect(qrDescription(encodeQr('https://example.com/')!)).toContain('level L')
  })
  it('refuses empty and too-long text and takes the biggest size', () => {
    expect(encodeQr('')).toBeNull()
    expect(encodeQr('a'.repeat(QR_MAX_BYTES + 1))).toBeNull()
    expect(encodeQr('a'.repeat(QR_MAX_BYTES))?.version).toBe(10)
  })
  it('counts UTF-8 bytes', () => {
    expect(encodeQr('é'.repeat(136))).toBeNull()
    expect(encodeQr('é'.repeat(135))).not.toBeNull()
  })
})
