/**
 * Human readable page ids (spec 05.34, KNW-480).
 */
import { describe, expect, it } from 'vitest'
import {
  HUMAN_ID_PAD,
  HUMAN_ID_PREFIX_MAX,
  HUMAN_ID_TIMESTAMP_DIGITS,
  allocateHumanIds,
  formatHumanId,
  formatOfId,
  humanIdFromLink,
  isValidHumanId,
  isValidPrefix,
  nextHumanIdValue,
  parseHumanId,
  planFormatChange,
  resolveHumanId,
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

describe('nextHumanIdValue and allocateHumanIds', () => {
  it('takes the counter forward and clears ids already in use', () => {
    expect(nextHumanIdValue(0)).toBe(1)
    expect(nextHumanIdValue(41)).toBe(42)
    expect(nextHumanIdValue(0, ['ZK-0042', 'ZK-0007'])).toBe(43)
    expect(nextHumanIdValue(90, ['ZK-0042'])).toBe(91)
  })

  it('never reuses a number after a purge, because the counter keeps it', () => {
    expect(nextHumanIdValue(7, ['ZK-0006'])).toBe(8)
  })

  it('allocates a run of ids and reports the counter to store', () => {
    const out = allocateHumanIds({ kind: 'prefix', prefix: 'ZK' }, 41, 3)
    expect(out).toEqual({ ids: ['ZK-0042', 'ZK-0043', 'ZK-0044'], nextCounter: 44 })
    expect(allocateHumanIds({ kind: 'timestamp' }, 0, 2).ids).toEqual([
      '000000000001',
      '000000000002',
    ])
  })

  it('refuses a fractional count', () => {
    expect(() => allocateHumanIds({ kind: 'timestamp' }, 0, 1.5)).toThrow(RangeError)
  })
})

describe('planFormatChange', () => {
  it('keeps existing ids as they are and reports a mixed workspace', () => {
    const out = planFormatChange({ kind: 'timestamp' }, ['ZK-0042', '202612020207'])
    expect(out.format).toEqual({ kind: 'timestamp' })
    expect(out.unchanged).toEqual(['ZK-0042', '202612020207'])
    expect(out.mixed).toBe(true)
  })

  it('is not mixed when every id shares a format, and works with no ids', () => {
    expect(planFormatChange({ kind: 'timestamp' }, ['ZK-0042']).mixed).toBe(false)
    expect(planFormatChange({ kind: 'prefix', prefix: 'ZK' })).toEqual({
      format: { kind: 'prefix', prefix: 'ZK' },
      unchanged: [],
      mixed: false,
    })
  })

  it('refuses a bad prefix', () => {
    expect(() => planFormatChange({ kind: 'prefix', prefix: 'toolong' })).toThrow(RangeError)
  })

  it('reads the format of an id', () => {
    expect(formatOfId('ZK-0042')).toBe('prefix')
    expect(formatOfId('202612020207')).toBe('timestamp')
    expect(formatOfId('nope')).toBeNull()
  })
})

describe('resolveHumanId', () => {
  it('finds the stored id a typed id means, whatever its case or padding', () => {
    expect(resolveHumanId('zk-42', ['ZK-0042', 'ZK-0007'])).toBe('ZK-0042')
    expect(resolveHumanId('ZK-0042', ['ZK-0042'])).toBe('ZK-0042')
  })

  it('returns null for an id the workspace does not hold', () => {
    expect(resolveHumanId('ZK-0999', ['ZK-0042'])).toBeNull()
    expect(resolveHumanId('not an id', ['ZK-0042'])).toBeNull()
  })
})
