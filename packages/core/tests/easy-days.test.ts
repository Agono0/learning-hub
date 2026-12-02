import { describe, expect, it } from 'vitest'
import { applyEasyDays, EASY_DAY_SLACK_DAYS, localDay } from '../src/decks/easy-days'

// 2026-12-04 is a Friday; 2026-12-05 a Saturday; 2026-12-06 a Sunday.
const FRIDAY = '2026-12-04T09:00:00Z'

describe('easy days', () => {
  it('changes nothing when no weekday is marked', () => {
    const move = applyEasyDays({ dueAt: FRIDAY, timeZone: 'Africa/Cairo', easyDays: [] })
    expect(move).toEqual({ day: '2026-12-04', moved: false, reason: 'not-easy', shift: 0 })
  })

  it('leaves a day that is not marked alone', () => {
    const move = applyEasyDays({ dueAt: FRIDAY, timeZone: 'Africa/Cairo', easyDays: [3] })
    expect(move.day).toBe('2026-12-04')
    expect(move.moved).toBe(false)
  })

  it('moves off a marked day to the nearest lighter day inside the slack', () => {
    // Friday and Saturday marked: the nearest free day is Sunday, two days on.
    const move = applyEasyDays({ dueAt: FRIDAY, timeZone: 'Africa/Cairo', easyDays: [5, 6] })
    expect(move).toEqual({ day: '2026-12-06', moved: true, reason: 'moved', shift: 2 })
  })

  it('keeps the exact day when there is no slack', () => {
    const move = applyEasyDays({
      dueAt: FRIDAY,
      timeZone: 'Africa/Cairo',
      easyDays: [5],
      slackDays: 0,
    })
    expect(move).toEqual({ day: '2026-12-04', moved: false, reason: 'no-slack', shift: 0 })
  })

  it('keeps the exact day when every weekday is marked easy', () => {
    const move = applyEasyDays({
      dueAt: FRIDAY,
      timeZone: 'Africa/Cairo',
      easyDays: [0, 1, 2, 3, 4, 5, 6],
    })
    expect(move).toEqual({ day: '2026-12-04', moved: false, reason: 'no-lighter-day', shift: 0 })
  })

  it('reads the weekday in the learner zone, not the host zone', () => {
    // 22:30 UTC on Thursday is 00:30 Friday in Cairo.
    const instant = '2026-12-03T22:30:00Z'
    expect(localDay(instant, 'UTC').weekday).toBe(4)
    expect(localDay(instant, 'Africa/Cairo').weekday).toBe(5)
    // The Cairo Friday is easy, so the card lands on Saturday, not on the UTC Thursday.
    const move = applyEasyDays({ dueAt: instant, timeZone: 'Africa/Cairo', easyDays: [5] })
    expect(move.day).toBe('2026-12-05')
    expect(move.moved).toBe(true)
    expect(applyEasyDays({ dueAt: instant, timeZone: 'UTC', easyDays: [5] }).moved).toBe(false)
  })

  it('defaults the slack to the fuzz window', () => {
    expect(EASY_DAY_SLACK_DAYS).toBe(2)
  })
})
