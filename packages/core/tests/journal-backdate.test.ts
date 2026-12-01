/** JRA-203: a journal entry may be written up to seven days back, and no further. */
import { describe, expect, it } from 'vitest'
import { JOURNAL_BACKDATE_WINDOW_DAYS, journalDateWindowError } from '../src/journal'

const TODAY = '2026-12-01'

describe('journalDateWindowError', () => {
  it('accepts today and exactly seven days back', () => {
    expect(JOURNAL_BACKDATE_WINDOW_DAYS).toBe(7)
    expect(journalDateWindowError('2026-12-01', TODAY)).toBeNull()
    expect(journalDateWindowError('2026-11-30', TODAY)).toBeNull()
    expect(journalDateWindowError('2026-11-24', TODAY)).toBeNull()
  })

  it('refuses eight days back', () => {
    expect(journalDateWindowError('2026-11-23', TODAY)).toBe('too_old')
  })

  it('refuses a future day', () => {
    expect(journalDateWindowError('2026-12-02', TODAY)).toBe('future')
  })

  it('refuses a date that is not real', () => {
    expect(journalDateWindowError('2026-02-31', TODAY)).toBe('too_old')
    expect(journalDateWindowError('tomorrow', TODAY)).toBe('too_old')
  })

  it('crosses a month and a year boundary', () => {
    expect(journalDateWindowError('2025-12-26', '2026-01-02')).toBeNull()
    expect(journalDateWindowError('2025-12-25', '2026-01-02')).toBe('too_old')
  })
})
