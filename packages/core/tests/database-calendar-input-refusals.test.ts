import { expect, it } from 'vitest'
import { addCalendarDays, calendarGrid, calendarToday } from '../src/databases/calendar'

it('refuses calendar movement past 100 years and non-integer steps', () => {
  expect(addCalendarDays('2026-12-01', 36600)).toBe('2127-02-15')
  expect(addCalendarDays('2026-12-01', -36600)).toBe('1926-09-17')
  expect(() => addCalendarDays('2026-12-01', 36601)).toThrow('100 years')
  expect(() => addCalendarDays('2026-12-01', -36601)).toThrow('100 years')
  expect(() => addCalendarDays('2026-12-01', 1.5)).toThrow('100 years')
  expect(() => addCalendarDays('2026-12-01', Number.MAX_SAFE_INTEGER)).toThrow('100 years')
})

it('refuses an unusable current clock instead of guessing today', () => {
  expect(() => calendarToday('UTC', Number.NaN)).toThrow('Invalid current date')
  expect(() => calendarToday('UTC', Number.POSITIVE_INFINITY)).toThrow('Invalid current date')
  expect(() => calendarToday('Africa/Cairo', Number.NaN)).toThrow('Invalid current date')
})

it('refuses a week start outside Saturday, Sunday and Monday', () => {
  expect(() => calendarGrid('2026-11-15', 2 as unknown as 0 | 1 | 6)).toThrow(
    'Saturday, Sunday or Monday',
  )
  expect(() => calendarGrid('2026-11-15', 7 as unknown as 0 | 1 | 6)).toThrow(
    'Saturday, Sunday or Monday',
  )
})
