import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REVIEW_PREFS,
  REVIEW_LIST_MAX,
  buildReviewPrompt,
  decideReview,
  normalizePrefs,
  skipThisWeek,
  weekKey,
  type InboxReviewItem,
} from '../src/capture/weekly-review'

const item = (id: number, createdAt: string, filed = false): InboxReviewItem => ({
  id,
  text: `t${id}`,
  createdAt,
  filed,
})
const on = { ...DEFAULT_REVIEW_PREFS, enabled: true, weekday: 0, time: '10:00' }
const base = {
  prefs: on,
  day: '2026-12-06', // a Sunday
  weekday: 0,
  now: '10:30',
  quietStart: '22:00',
  quietEnd: '08:00',
  items: [item(1, '2026-11-01T00:00:00Z')],
  lastSentDay: null,
}

describe('weekly inbox review (RLS-004)', () => {
  it('is off by default', () => {
    expect(DEFAULT_REVIEW_PREFS.enabled).toBe(false)
    expect(decideReview({ ...base, prefs: DEFAULT_REVIEW_PREFS })).toEqual({
      send: false,
      reason: 'off',
    })
  })

  it('lists the 20 oldest unfiled items, oldest first', () => {
    const items = Array.from({ length: 30 }, (_, i) =>
      item(i + 1, `2026-11-${String(30 - i).padStart(2, '0')}T00:00:00Z`),
    )
    items.push(item(99, '2026-10-01T00:00:00Z', true))
    const prompt = buildReviewPrompt(items)!
    expect(prompt.items).toHaveLength(REVIEW_LIST_MAX)
    expect(prompt.totalUnfiled).toBe(30)
    expect(prompt.items[0]!.createdAt <= prompt.items[1]!.createdAt).toBe(true)
    expect(prompt.items.some((i) => i.filed)).toBe(false)
  })

  it('sends no prompt for an empty inbox', () => {
    expect(buildReviewPrompt([item(1, '2026-11-01T00:00:00Z', true)])).toBeNull()
    expect(decideReview({ ...base, items: [] })).toEqual({ send: false, reason: 'empty' })
  })

  it('goes out on the chosen day at or after the chosen time', () => {
    expect(decideReview(base).send).toBe(true)
    expect(decideReview({ ...base, now: '09:00' })).toEqual({ send: false, reason: 'not-yet' })
    expect(decideReview({ ...base, weekday: 3 })).toEqual({ send: false, reason: 'wrong-day' })
    expect(decideReview({ ...base, lastSentDay: base.day })).toEqual({
      send: false,
      reason: 'already-sent',
    })
  })

  it('follows quiet hours', () => {
    const quiet = { ...base, prefs: { ...on, time: '07:00' }, now: '07:30' }
    expect(decideReview(quiet)).toEqual({ send: false, reason: 'quiet-hours' })
    expect(decideReview({ ...quiet, now: '08:05' }).send).toBe(true)
  })

  it('skip once skips this week only', () => {
    const skipped = skipThisWeek(on, '2026-12-06')
    expect(decideReview({ ...base, prefs: skipped })).toEqual({ send: false, reason: 'skipped' })
    expect(decideReview({ ...base, prefs: skipped, day: '2026-12-13' }).send).toBe(true)
    expect(weekKey('2026-12-09')).toBe('2026-12-06')
  })

  it('repairs bad saved prefs field by field', () => {
    expect(normalizePrefs({ enabled: true, weekday: 9, time: '25:00' })).toEqual({
      enabled: true,
      weekday: 0,
      time: '10:00',
      skipOnce: null,
    })
  })
})
