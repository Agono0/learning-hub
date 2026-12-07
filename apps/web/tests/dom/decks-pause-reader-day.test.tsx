/**
 * A deck paused late at night is planned against the reader's day, not UTC's (#2905).
 *
 * The pause request carried `today: new Date().toISOString().slice(0, 10)`. The handler plans the
 * pause from that value and answers `paused: isPausedOn(plan.pausedUntil, today)`, so east of UTC,
 * after the reader's midnight, the page sent yesterday and the deck read as paused on a day it was
 * not. The boundary below is 12:00 UTC on 5 December, which is 02:00 on 6 December in Kiritimati
 * (UTC+14): the reader's day is the 6th and UTC's is the 5th.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pauseBody } from '../../app/decks/page'

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('calendar.timezone', JSON.stringify('Pacific/Kiritimati'))
  window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
  window.localStorage.clear()
})

describe('the pause request body', () => {
  it('carries the reader day when UTC is still on the day before', () => {
    expect(pauseBody('2026-12-20')).toEqual({ until: '2026-12-20', today: '2026-12-06' })
  })

  it('carries the same day when UTC and the reader agree', () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))
    vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'))
    expect(pauseBody('2026-12-20').today).toBe('2026-12-05')
  })
})
