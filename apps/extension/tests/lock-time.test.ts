/**
 * LOK-602 rule 3 — a lock that ends after midnight must not read as ending today.
 */
import { describe, expect, it } from 'vitest'
import { formatLockEnd, isSameLocalDay } from '../src/lock-time'

const at = (iso: string) => new Date(iso).getTime()

describe('isSameLocalDay', () => {
  it('is true within one local day', () => {
    expect(isSameLocalDay(at('2026-12-01T09:00:00'), at('2026-12-01T23:30:00'))).toBe(true)
  })

  it('is false across midnight', () => {
    expect(isSameLocalDay(at('2026-12-01T23:30:00'), at('2026-12-02T00:30:00'))).toBe(false)
  })
})

describe('formatLockEnd', () => {
  it('shows only the time when the lock ends today', () => {
    const now = at('2026-12-01T09:00:00')
    const end = at('2026-12-01T11:00:00')
    const text = formatLockEnd(end, now, 'en-US')
    expect(text).toBe(new Date(end).toLocaleTimeString('en-US'))
    expect(text).not.toContain('2026')
  })

  it('adds the date when the lock ends after midnight', () => {
    const now = at('2026-12-01T23:30:00')
    const end = at('2026-12-02T01:30:00')
    const text = formatLockEnd(end, now, 'en-US')
    expect(text).toContain(new Date(end).toLocaleDateString('en-US'))
    expect(text).toContain(new Date(end).toLocaleTimeString('en-US'))
  })

  it('returns an empty string for an invalid instant instead of "Invalid Date"', () => {
    expect(formatLockEnd(Number.NaN, Date.now(), 'en-US')).toBe('')
  })
})
