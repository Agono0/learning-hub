/**
 * A due day in the overdue sentence is a date, not the stored key (issue #2357).
 *
 * The sentence used to carry `late.dayKey` straight into the catalog, so an Arabic screen printed
 * `أقدمها من 2026-12-02`: Latin digits in machine order inside an Arabic sentence, while every other
 * date on the page went through the app's formatter.
 */
import { describe, expect, it } from 'vitest'
import { dueDayLabel } from '../src/components/reading/lists/due-day'

describe('a due day said in a sentence', () => {
  it('prints a date, not the stored day key', () => {
    const said = dueDayLabel('2026-12-02')
    expect(said).not.toBe('2026-12-02')
    expect(said).not.toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(said).toContain('2026')
  })

  it('keeps the day that was chosen, not the day before it', () => {
    // A day key parsed as an instant is UTC midnight and shows the previous day west of Greenwich.
    expect(dueDayLabel('2026-12-02')).toMatch(/(^|\D)2(\D|$)/)
  })

  it('returns a value it cannot read unchanged, rather than inventing a date', () => {
    expect(dueDayLabel('')).toBe('')
    expect(dueDayLabel('someday')).toBe('someday')
  })
})
