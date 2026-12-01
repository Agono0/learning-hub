/**
 * What counts as a day of writing (JRA-104, JRA-204): a journal row can exist only
 * because an AI insight was stored against its day, and such a row must not count as
 * a written day anywhere the app counts days.
 */
import { describe, expect, it } from 'vitest'
import { journalDayIsWritten } from '../src/journal'

describe('journalDayIsWritten', () => {
  it('counts a day with any of the three text fields', () => {
    expect(journalDayIsWritten({ smallWins: 'shipped the audit' })).toBe(true)
    expect(journalDayIsWritten({ gratitude: 'quiet morning' })).toBe(true)
    expect(journalDayIsWritten({ worryDump: 'the exam' })).toBe(true)
  })

  it('counts a mood-only check-in, because recording a mood is a journal act', () => {
    expect(journalDayIsWritten({ mood: 3 })).toBe(true)
  })

  it('does not count a row that only carries an AI insight', () => {
    expect(journalDayIsWritten({})).toBe(false)
    expect(journalDayIsWritten({ smallWins: '', gratitude: null, worryDump: null })).toBe(false)
    expect(journalDayIsWritten({ smallWins: '   ', mood: null })).toBe(false)
  })
})
