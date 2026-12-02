/**
 * Human readable page ids (spec 05.34, KNW-480).
 */
import { describe, expect, it } from 'vitest'
import {
  HUMAN_ID_PAD,
  HUMAN_ID_PREFIX_MAX,
  HUMAN_ID_TIMESTAMP_DIGITS,
  formatHumanId,
  humanIdFromLink,
  isValidHumanId,
  isValidPrefix,
  parseHumanId,
} from '../src/pages/human-id'

describe('isValidPrefix', () => {
  it('accepts 1 to 6 Latin letters', () => {
    expect(isValidPrefix('Z')).toBe(true)
    expect(isValidPrefix('ZK')).toBe(true)
    expect(isValidPrefix('a'.repeat(HUMAN_ID_PREFIX_MAX))).toBe(true)
  })

  it('rejects longer prefixes, digits and non-Latin letters', () => {
    expect(isValidPrefix('a'.repeat(HUMAN_ID_PREFIX_MAX + 1))).toBe(false)
    expect(isValidPrefix('')).toBe(false)
    expect(isValidPrefix('Z1')).toBe(false)
    expect(isValidPrefix('زي')).toBe(false)
    expect(isValidPrefix('ZK-')).toBe(false)
  })
})

describe('formatHumanId', () => {
  it('pads a prefix id to four digits and upper cases the prefix', () => {
    expect(formatHumanId({ kind: 'prefix', prefix: 'zk' }, 42)).toBe('ZK-0042')
    expect(formatHumanId({ kind: 'prefix', prefix: 'ZK' }, 1)).toBe('ZK-0001')
  })

  it('grows past four digits rather than truncating', () => {
    expect(formatHumanId({ kind: 'prefix', prefix: 'ZK' }, 12345)).toBe('ZK-12345')
  })

  it('writes a twelve digit timestamp id', () => {
    expect(formatHumanId({ kind: 'timestamp' }, 202612020207)).toBe('202612020207')
    expect(formatHumanId({ kind: 'timestamp' }, 1)).toBe('000000000001')
    expect(HUMAN_ID_TIMESTAMP_DIGITS).toBe(12)
  })

  it('refuses a bad prefix or a negative number', () => {
    expect(() => formatHumanId({ kind: 'prefix', prefix: 'toolong' }, 1)).toThrow(RangeError)
    expect(() => formatHumanId({ kind: 'prefix', prefix: 'ZK' }, -1)).toThrow(RangeError)
    expect(() => formatHumanId({ kind: 'prefix', prefix: 'ZK' }, 1.5)).toThrow(RangeError)
  })

  it('keeps the pad where the format says', () => {
    expect(HUMAN_ID_PAD).toBe(4)
  })
})

describe('parseHumanId', () => {
  it('reads a prefix id and upper cases the prefix', () => {
    expect(parseHumanId('ZK-0042')).toEqual({ kind: 'prefix', prefix: 'ZK', value: 42 })
    expect(parseHumanId('zk-42')).toEqual({ kind: 'prefix', prefix: 'ZK', value: 42 })
  })

  it('reads a timestamp id', () => {
    expect(parseHumanId('202612020207')).toEqual({ kind: 'timestamp', value: 202612020207 })
  })

  it('rejects anything else', () => {
    expect(parseHumanId('ZK-')).toBeNull()
    expect(parseHumanId('ZK0042')).toBeNull()
    expect(parseHumanId('toolong-0001')).toBeNull()
    expect(parseHumanId('2026120202070')).toBeNull()
    expect(isValidHumanId('ZK-0042')).toBe(true)
    expect(isValidHumanId('nope')).toBe(false)
  })
})

describe('humanIdFromLink', () => {
  it('reads a plain, aliased, anchored and embedded link', () => {
    expect(humanIdFromLink('[[ZK-0042]]')).toBe('ZK-0042')
    expect(humanIdFromLink('[[zk-42|the plan]]')).toBe('ZK-0042')
    expect(humanIdFromLink('[[ZK-0042#part one]]')).toBe('ZK-0042')
    expect(humanIdFromLink('![[ZK-0042]]')).toBe('ZK-0042')
  })

  it('returns null for a link that is not a human id', () => {
    expect(humanIdFromLink('[[Some page]]')).toBeNull()
    expect(humanIdFromLink('ZK-0042')).toBeNull()
    expect(humanIdFromLink('[[ZK-0042]] and more')).toBeNull()
  })
})
