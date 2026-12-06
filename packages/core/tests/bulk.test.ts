/**
 * @file packages/core/tests/bulk.test.ts
 * @description Bulk actions made checkable before they run (spec 16.55 CNF-003).
 *
 * The cases follow the rules in order: the count, the first five names, the undo window, the limit per
 * action, and the progress line.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  BULK_LIMIT,
  BULK_SAMPLE_SIZE,
  BULK_UNDO_MS,
  bulkAllowed,
  bulkProgress,
  bulkSummary,
  canUndo,
} from '../src/destructive/bulk'

const en = createTranslator('en')

function names(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `Note ${i + 1}`)
}

describe('CNF-003 bulk actions safety', () => {
  it('shows the count and the first five names', () => {
    const summary = bulkSummary(names(12), en)
    expect(summary.count).toBe(12)
    expect(summary.sample).toHaveLength(BULK_SAMPLE_SIZE)
    expect(summary.sample[0]).toBe('Note 1')
    expect(summary.unnamed).toBe(7)
    // The catalog's plural block picks its category from the number: twelve takes `other`.
    expect(summary.text).toBe(en.t('destructive.bulk.summary', { count: 12 }))
    expect(summary.overLimit).toBe(false)
  })

  it("writes the count in the reader's numerals", () => {
    // The count goes into the message as a number, so the plural block picks its category and the
    // translator writes the digits the reader chose. A pre-formatted string does neither.
    const arabic = createTranslator('ar-EG', undefined, { numerals: 'arab' })
    const summary = bulkSummary(names(3), arabic)
    expect(summary.text).toMatch(/[\u0660-\u0669]/)
  })

  it('names every item when the selection is small', () => {
    const summary = bulkSummary(names(3), en)
    expect(summary.sample).toHaveLength(3)
    expect(summary.unnamed).toBe(0)
  })

  it('refuses a selection past the limit, and says how to do it', () => {
    const summary = bulkSummary(names(BULK_LIMIT + 1), en)
    expect(summary.overLimit).toBe(true)
    expect(summary.text).toContain('groups of 500')
    expect(bulkAllowed(BULK_LIMIT + 1)).toBe(false)
  })

  it('allows what is inside the limit, and nothing when the selection is empty', () => {
    expect(bulkAllowed(1)).toBe(true)
    expect(bulkAllowed(BULK_LIMIT)).toBe(true)
    expect(bulkAllowed(0)).toBe(false)
  })

  it('keeps undo for thirty seconds', () => {
    expect(BULK_UNDO_MS).toBe(30_000)
    expect(canUndo(1_000, 1_000)).toBe(true)
    expect(canUndo(1_000, 1_000 + BULK_UNDO_MS - 1)).toBe(true)
    expect(canUndo(1_000, 1_000 + BULK_UNDO_MS)).toBe(false)
    expect(canUndo(1_000, 500)).toBe(false)
  })

  it('shows progress as a count', () => {
    expect(bulkProgress(3, 12, en)).toBe('3 of 12')
    expect(bulkProgress(20, 12, en)).toBe('12 of 12')
    expect(bulkProgress(-1, 12, en)).toBe('0 of 12')
  })
})
