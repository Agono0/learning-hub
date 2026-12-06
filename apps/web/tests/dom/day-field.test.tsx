import { describe, expect, it } from 'vitest'
import { dayFieldOrder, dayPlaceholder, displayDay, readTypedDay } from '@/lib/day-field'

/**
 * #3258: the vacation date field has to ask for a day in the reader's own order, and read back what
 * it asked for. The order is taken from Intl for the app locale, so these assertions are about the
 * two locales the app ships, not about a table in the helper.
 */
describe('day field', () => {
  it('asks in the order the locale writes', () => {
    expect(dayPlaceholder('ar')).toBe('dd/mm/yyyy')
    expect(dayPlaceholder('en')).toBe('mm/dd/yyyy')
    expect(dayFieldOrder('ar')).toEqual(['day', 'month', 'year'])
    expect(dayFieldOrder('en')).toEqual(['month', 'day', 'year'])
  })

  it('shows a stored day key in that order', () => {
    expect(displayDay('2026-12-31', 'ar')).toBe('31/12/2026')
    expect(displayDay('2026-12-31', 'en')).toBe('12/31/2026')
  })

  it('reads what it asked for', () => {
    expect(readTypedDay('31/12/2026', 'ar')).toBe('2026-12-31')
    expect(readTypedDay('12/31/2026', 'en')).toBe('2026-12-31')
    expect(readTypedDay('٣١/١٢/٢٠٢٦', 'ar')).toBe('2026-12-31')
    expect(readTypedDay('2026-12-31', 'en')).toBeNull()
  })

  it('refuses a day the calendar does not have', () => {
    expect(readTypedDay('30/02/2026', 'ar')).toBeNull()
  })
})
