/**
 * #3189: the dashboard header ignored the stored numerals preference in two places.
 *
 * The fresh-start banner formatted its date with `formatDate(new Date(), loc, {...})` and no
 * `numerals`, so an Arabic reader with `language.numerals = 'arab'` saw Latin digits. The header
 * subtitle was handed `d.dateKey`, a calendar day (`YYYY-MM-DD`), as `{date}`, so it printed the
 * stored string rather than a date.
 *
 * The behaviour check below pins the formatter the page now uses; the source check holds the two
 * call sites, because rendering the page itself needs the whole dashboard fixture.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatCalendarDay } from '../src/lib/app-locale'

describe('a calendar day in the reader’s digits', () => {
  it('writes Arabic-Indic digits when the reader chose them', () => {
    const day = formatCalendarDay('2026-12-05', 'ar', 'arab')
    expect(day).not.toBe('2026-12-05')
    expect(day).toMatch(/[\u0660-\u0669]/)
  })

  it('keeps Latin digits for a Latin preference, in either language', () => {
    for (const locale of ['en', 'ar']) {
      const day = formatCalendarDay('2026-12-05', locale, 'latn')
      expect(day).toContain('2026')
      expect(day).not.toMatch(/[\u0660-\u0669]/)
    }
  })

  it('reads the day in UTC, so it does not slip a day west of UTC', () => {
    // 2026-12-05 in UTC is the 5th everywhere; formatting it in a western zone would say the 4th.
    expect(formatCalendarDay('2026-12-05', 'en', 'latn')).toContain('5')
  })
})

describe('the dashboard header passes the preference through', () => {
  const page = readFileSync(join(__dirname, '..', 'app', 'page.tsx'), 'utf8')

  it('formats the fresh-start date with the stored numerals', () => {
    expect(page).toMatch(/formatDate\(\s*new Date\(\),\s*loc,/)
    expect(page).toMatch(/numerals: string = cp\.numerals/)
  })

  it('formats the subtitle day instead of printing dateKey', () => {
    // The header builds `dateLabel` from the day `dateKey` names and passes the reader's numerals
    // into the formatter. Pinning that shape rather than one call site keeps the check true if the
    // header is refactored again, while still failing if `dateKey` goes back on screen raw.
    expect(page).not.toMatch(/date: d\.dateKey/)
    expect(page).toMatch(/date: dateLabel/)
    expect(page).toMatch(/const dateLabel = formatDate\([\s\S]{0,240}?numerals,/)
  })
})
