/**
 * Planning a bulk triage (spec 17.14, ITG-006).
 *
 * The cases are the ones that would cost a person captures if they were wrong: an empty selection that
 * behaves like "everything", a duplicate id applied twice, a batch over the cap that runs half way, and a
 * deferral with no real date.
 */
import { describe, it, expect } from 'vitest'
import { MAX_BULK_ITEMS, bulkSummary, planBulkTriage } from '../src/capture/bulk'

describe('planBulkTriage', () => {
  it('accepts a discard of several ids', () => {
    const result = planBulkTriage({ ids: [3, 1, 2], action: 'discard' })
    expect(result).toEqual({ ok: true, plan: { action: 'discard', ids: [3, 1, 2] } })
  })

  it('deduplicates ids and keeps the order they were given in', () => {
    const result = planBulkTriage({ ids: [5, 3, 5, 9, 3], action: 'discard' })
    expect(result.ok && result.plan.ids).toEqual([5, 3, 9])
  })

  it('refuses an empty selection instead of meaning "everything"', () => {
    expect(planBulkTriage({ ids: [], action: 'discard' })).toEqual({ ok: false, error: 'empty' })
  })

  it('refuses a batch over the cap rather than trimming it', () => {
    const ids = Array.from({ length: MAX_BULK_ITEMS + 1 }, (_, i) => i + 1)
    expect(planBulkTriage({ ids, action: 'discard' })).toEqual({ ok: false, error: 'too-many' })
  })

  it('allows exactly the cap', () => {
    const ids = Array.from({ length: MAX_BULK_ITEMS }, (_, i) => i + 1)
    expect(planBulkTriage({ ids, action: 'discard' }).ok).toBe(true)
  })

  it('refuses an id that is not a positive integer', () => {
    expect(planBulkTriage({ ids: [1, 0], action: 'discard' })).toEqual({
      ok: false,
      error: 'invalid-id',
    })
    expect(planBulkTriage({ ids: [1, 2.5], action: 'discard' })).toEqual({
      ok: false,
      error: 'invalid-id',
    })
  })

  it('refuses accept, because a batch has no destination to give it', () => {
    expect(planBulkTriage({ ids: [1], action: 'accept' })).toEqual({
      ok: false,
      error: 'unknown-action',
    })
  })

  it('needs a real date for a deferral', () => {
    expect(planBulkTriage({ ids: [1], action: 'defer' })).toEqual({
      ok: false,
      error: 'missing-date',
    })
    expect(planBulkTriage({ ids: [1], action: 'defer', date: 'tomorrow' })).toEqual({
      ok: false,
      error: 'missing-date',
    })
    expect(planBulkTriage({ ids: [1], action: 'defer', date: '2026-12-03' })).toEqual({
      ok: true,
      plan: { action: 'defer', ids: [1], date: '2026-12-03' },
    })
  })

  it('does not mutate the ids it was given', () => {
    const ids = [2, 1, 2]
    planBulkTriage({ ids, action: 'discard' })
    expect(ids).toEqual([2, 1, 2])
  })
})

describe('bulkSummary', () => {
  it('counts what was applied, in the singular and the plural', () => {
    expect(bulkSummary('discard', 1)).toBe('1 capture discarded')
    expect(bulkSummary('discard', 4)).toBe('4 captures discarded')
    expect(bulkSummary('defer', 2)).toBe('2 captures deferred')
  })

  it('says how many failed instead of hiding them', () => {
    expect(bulkSummary('discard', 3, 2)).toBe('3 captures discarded, 2 could not be discarded')
  })
})
