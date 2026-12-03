/**
 * PLAT-1044 — the row-limit guard. The cap and fallback are read from the shipped db helper.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ROW_LIMIT,
  MAX_ROW_LIMIT,
  bindsRawLimit,
  rowLimit,
} from './contracts/platform-row-limit'

const limits = readFileSync(new URL('../../../packages/db/src/limits.ts', import.meta.url), 'utf8')

describe('the constants are the shipped ones', () => {
  it('cap', () => {
    const shipped = /export const MAX_ROW_LIMIT = ([\d_]+)/.exec(limits)?.[1]?.replace(/_/g, '')
    expect(Number(shipped)).toBe(MAX_ROW_LIMIT)
  })

  it('fallback', () => {
    expect(limits).toContain('fallback = 50')
    expect(DEFAULT_ROW_LIMIT).toBe(50)
  })
})

describe('an unusable limit never becomes a full-table read (rules 1-2)', () => {
  it('negative, NaN and non-numeric fall back', () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(rowLimit(bad)).toBe(DEFAULT_ROW_LIMIT)
    }
    expect(rowLimit('7' as unknown as number)).toBe(DEFAULT_ROW_LIMIT)
  })

  it('a valid value passes through floored', () => {
    expect(rowLimit(7)).toBe(7)
    expect(rowLimit(7.9)).toBe(7)
    expect(rowLimit(0)).toBe(0)
  })
})

describe('the cap bounds the upper end (rule 3)', () => {
  it('clamps above the cap', () => {
    expect(rowLimit(MAX_ROW_LIMIT + 1)).toBe(MAX_ROW_LIMIT)
    expect(rowLimit(1_000_000)).toBe(MAX_ROW_LIMIT)
  })
})

describe('raw input is never bound (rule 1)', () => {
  it('says so', () => {
    expect(bindsRawLimit()).toBe(false)
  })
})
