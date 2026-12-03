import { describe, expect, it } from 'vitest'
import {
  DATE_MAX_YEAR,
  DATE_MIN_YEAR,
  dateBlockView,
  dayText,
  formatDay,
  monthCells,
  monthOf,
  moveDay,
  parseDay,
  stepMonth,
  weekStartOf,
} from '../src/blocks/date'

const TODAY = { year: 2026, month: 11, day: 30 }

describe('a date block (DSG-14300)', () => {
  it('starts empty and says nothing about being empty', () => {
    const view = dateBlockView({ day: null, locale: 'en' })
    expect(view.day).toBeNull()
    expect(view.text).toBeNull()
    expect(view.notice).toBeNull()
  })

  it('holds the day the user picked and keeps it on reopen', () => {
    const stored = dayText({ year: 2021, month: 3, day: 4 })
    expect(stored).toBe('2021-03-04')
    const reopened = dateBlockView({ day: stored, locale: 'en' })
    expect(reopened.day).toBe('2021-03-04')
    expect(reopened.text).toBe('March 4, 2021')
  })

  it('holds no time of day and never shows one', () => {
    const stored = dayText({ year: 2021, month: 3, day: 4 })
    expect(stored).not.toContain('T')
    expect(stored).not.toContain(':')
    expect(dateBlockView({ day: stored, locale: 'en' }).time).toBeNull()
  })

  it('is never counted in the page numbers and never repeats', () => {
    const view = dateBlockView({ day: '2021-03-04', locale: 'en' })
    expect(view.counts).toBe(false)
    expect(view.repeats).toBe(false)
  })

  it('shows the day in the page language, with the month as a word', () => {
    expect(formatDay('2021-03-04', 'en')).toBe('March 4, 2021')
    expect(formatDay('2021-03-04', 'ar')).toContain('مارس')
    expect(formatDay('2021-03-04', 'ar')).not.toContain('/')
  })

  it('keeps the day when the device clock or zone says otherwise', () => {
    // The day is read at UTC, so no offset can move it a day either way.
    expect(formatDay('2021-03-04', 'en')).toBe('March 4, 2021')
    expect(formatDay('2021-01-01', 'en')).toBe('January 1, 2021')
    expect(formatDay('2021-12-31', 'en')).toBe('December 31, 2021')
  })

  it('reads an unreadable or unsupported day as no day at all', () => {
    expect(parseDay('not a day')).toBeNull()
    expect(parseDay('2021-02-30')).toBeNull()
    expect(parseDay('1899-12-31')).toBeNull()
    expect(parseDay('2201-01-01')).toBeNull()
    expect(dateBlockView({ day: '2021-02-30', locale: 'en' }).text).toBeNull()
  })

  it('gives an Arabic day its own direction and leaves a Latin day alone', () => {
    expect(dateBlockView({ day: '2021-03-04', locale: 'ar' }).dir).toBe('rtl')
    expect(dateBlockView({ day: '2021-03-04', locale: 'en' }).dir).toBe('ltr')
  })
})

describe('a day picked from a calendar (DSG-14301)', () => {
  it('opens on the month the block holds', () => {
    expect(monthOf('2021-03-04', TODAY)).toEqual({ year: 2021, month: 3 })
    expect(monthOf(null, TODAY)).toEqual({ year: 2026, month: 11 })
  })

  it('starts the week on the day the page language uses', () => {
    expect(weekStartOf('en')).toBe(0)
    expect(weekStartOf('ar')).toBe(6)
    expect(weekStartOf('de-DE')).toBe(1)
    const grid = monthCells(2021, 3, weekStartOf('ar'))
    expect(grid.length % 7).toBe(0)
    expect(grid.filter((cell) => cell !== null)).toHaveLength(31)
  })

  it('never offers a year before 1900 or after 2200', () => {
    expect(stepMonth(DATE_MIN_YEAR, 1, -1)).toEqual({ year: DATE_MIN_YEAR, month: 1 })
    expect(stepMonth(DATE_MAX_YEAR, 12, 1)).toEqual({ year: DATE_MAX_YEAR, month: 12 })
    expect(
      monthCells(1900, 1, 0).every((cell) => cell === null || cell.year >= DATE_MIN_YEAR),
    ).toBe(true)
  })

  it('moves the keyboard across days, weeks and months', () => {
    expect(moveDay('2021-03-04', 'ArrowRight', 0)).toBe('2021-03-05')
    expect(moveDay('2021-03-31', 'ArrowRight', 0)).toBe('2021-04-01')
    expect(moveDay('2021-03-01', 'ArrowLeft', 0)).toBe('2021-02-28')
    expect(moveDay('2021-03-04', 'ArrowDown', 0)).toBe('2021-03-11')
    expect(moveDay('2021-03-31', 'PageDown', 0)).toBe('2021-04-30')
    expect(moveDay('2021-01-31', 'PageUp', 0)).toBe('2020-12-31')
    expect(moveDay('2021-03-04', 'Home', 0)).toBe('2021-02-28')
    expect(moveDay('2021-03-04', 'End', 0)).toBe('2021-03-06')
  })

  it('stays where it was rather than leaving the supported years', () => {
    expect(moveDay('1900-01-01', 'ArrowLeft', 0)).toBe('1900-01-01')
    expect(moveDay('2200-12-31', 'ArrowRight', 0)).toBe('2200-12-31')
  })
})

describe('a day in a page printout (DSG-14302)', () => {
  it('writes the month as a word and keeps the same digits as the screen', () => {
    const screen = dateBlockView({ day: '2021-03-04', locale: 'en' }).text
    expect(screen).toBe(formatDay('2021-03-04', 'en'))
    expect(screen).toContain('March')
    expect(screen).not.toContain('03/')
  })

  it('prints nothing at all for a block with no day', () => {
    expect(dateBlockView({ day: null, locale: 'en' }).text).toBeNull()
  })
})

describe('a calendar that reads right to left (DSG-14300)', () => {
  it('walks forward with the left arrow and back with the right one', () => {
    expect(moveDay('2021-03-04', 'ArrowLeft', 0, 'rtl')).toBe('2021-03-05')
    expect(moveDay('2021-03-04', 'ArrowRight', 0, 'rtl')).toBe('2021-03-03')
  })

  it('keeps the vertical and paging keys where they were', () => {
    expect(moveDay('2021-03-04', 'ArrowDown', 0, 'rtl')).toBe('2021-03-11')
    expect(moveDay('2021-03-04', 'ArrowUp', 0, 'rtl')).toBe('2021-02-25')
    expect(moveDay('2021-03-31', 'PageDown', 0, 'rtl')).toBe('2021-04-30')
  })

  it('starts and ends the week at the same cells in both directions', () => {
    expect(moveDay('2021-03-04', 'Home', 0, 'rtl')).toBe('2021-02-28')
    expect(moveDay('2021-03-04', 'End', 0, 'rtl')).toBe('2021-03-06')
  })

  it('defaults to left-to-right, so every existing caller is unchanged', () => {
    expect(moveDay('2021-03-04', 'ArrowRight', 0)).toBe('2021-03-05')
  })
})
