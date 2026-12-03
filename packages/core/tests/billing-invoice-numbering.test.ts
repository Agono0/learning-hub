/**
 * Invoice numbering (NUM-001 to NUM-003, spec 15.74).
 *
 * What the billing screen depends on: a number is a Latin prefix, the issue year in the workspace's
 * billing timezone and a per-workspace sequence that never goes back; padding grows without
 * renumbering earlier numbers; a gap is recorded with a reason and the number stays spent.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PAD_WIDTH,
  erasureGap,
  formatInvoiceNumber,
  issueYear,
  nextSequence,
  parseInvoiceNumber,
  unexplainedGaps,
  validPrefix,
} from '../src/billing/invoice-numbering'

describe('invoice numbers', () => {
  it('formats prefix, year and a six-digit sequence', () => {
    expect(formatInvoiceNumber({ prefix: 'LH', year: 2026, sequence: 1 })).toBe('LH-2026-000001')
    expect(DEFAULT_PAD_WIDTH).toBe(6)
  })

  it('grows the padding for a sequence wider than it, without re-padding earlier numbers', () => {
    expect(formatInvoiceNumber({ prefix: 'LH', year: 2026, sequence: 999_999 })).toBe(
      'LH-2026-999999',
    )
    expect(formatInvoiceNumber({ prefix: 'LH', year: 2026, sequence: 1_000_000 })).toBe(
      'LH-2026-1000000',
    )
    expect(formatInvoiceNumber({ prefix: 'LH', year: 2026, sequence: 7 })).toBe('LH-2026-000007')
  })

  it('round-trips a number it issued', () => {
    const text = formatInvoiceNumber({ prefix: 'ACME', year: 2026, sequence: 42 })
    expect(parseInvoiceNumber(text)).toEqual({ prefix: 'ACME', year: 2026, sequence: 42 })
  })

  it('refuses a prefix that is not two to six Latin capitals, and a sequence below one', () => {
    expect(validPrefix('LH')).toBe(true)
    expect(validPrefix('acme')).toBe(false)
    expect(validPrefix('TOOLONGPREFIX')).toBe(false)
    expect(() => formatInvoiceNumber({ prefix: 'acme', year: 2026, sequence: 1 })).toThrow(
      RangeError,
    )
    expect(() => formatInvoiceNumber({ prefix: 'LH', year: 2026, sequence: 0 })).toThrow(RangeError)
  })

  it('takes the issue year from the billing timezone, so 00:30 on 1 January is the new year', () => {
    const instant = '2025-12-31T22:30:00.000Z'
    expect(issueYear(instant, 'Africa/Cairo')).toBe(2026)
    expect(issueYear(instant, 'UTC')).toBe(2025)
  })

  it('continues the sequence across a year rollover: the next number is highest ever plus one', () => {
    expect(nextSequence(0)).toBe(1)
    expect(nextSequence(41)).toBe(42)
    expect(() => nextSequence(-1)).toThrow(RangeError)
    // A number is never reused, so the input is the highest ever assigned, not the row count.
    expect(nextSequence(9)).toBe(10)
  })

  it('reports the sequences a recorded gap does not explain', () => {
    expect(unexplainedGaps({ issued: [1, 2, 4], gaps: [] })).toEqual([3])
    expect(unexplainedGaps({ issued: [1, 2, 4], gaps: [{ sequence: 3 }] })).toEqual([])
    expect(unexplainedGaps({ issued: [], gaps: [] })).toEqual([])
  })

  it('records an erasure gap as the number and the reason, never the content', () => {
    const gap = erasureGap('LH-2026-000003', '2026-03-01')
    expect(gap).toEqual({
      number: 'LH-2026-000003',
      recordedOn: '2026-03-01',
      reason: 'erasure',
      keepsContent: false,
    })
  })
})
