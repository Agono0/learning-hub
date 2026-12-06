/**
 * The widget snapshot: the numbers the widget paints, and the two rules that keep it honest.
 *
 *  1. A section the dashboard could not read is reported as not readable, not zero. "0 due" and
 *     "we could not count" are different facts, and the widget prints a dash for the second.
 *  2. The next-up row carries the learner's own words only. App copy from the agenda is dropped
 *     so the Android renderer can supply it in the device language (Arabic included) instead of
 *     printing an English sentence inside an Arabic widget.
 */
import { describe, expect, it } from 'vitest'
import {
  DEGRADED_SECTION,
  WIDGET_SNAPSHOT_VERSION,
  buildWidgetSnapshot,
  isWidgetSnapshot,
  pickWidgetNext,
  type WidgetSnapshotSource,
} from '../src/platform/widget-snapshot'

const NOW = new Date('2026-12-05T02:04:00.000Z')

function source(overrides: Partial<WidgetSnapshotSource> = {}): WidgetSnapshotSource {
  return {
    dueCount: 12,
    reviewsToday: 3,
    reviewTarget: 20,
    streak: { current: 7, best: 21 },
    xpToday: 40,
    xpTotal: 1234,
    focusMinutesToday: 25,
    agenda: [
      { kind: 'lesson', title: 'Cell respiration' },
      { kind: 'journal', title: 'Review 12 due cards' },
    ],
    ...overrides,
  }
}

describe('buildWidgetSnapshot', () => {
  it('carries the numbers the widget draws', () => {
    const snapshot = buildWidgetSnapshot(source(), NOW)
    expect(snapshot.version).toBe(WIDGET_SNAPSHOT_VERSION)
    expect(snapshot.publishedAt).toBe(NOW.toISOString())
    expect(snapshot).toMatchObject({
      dueCount: 12,
      reviewsToday: 3,
      reviewTarget: 20,
      streakCurrent: 7,
      streakBest: 21,
      xpToday: 40,
      xpTotal: 1234,
      focusMinutesToday: 25,
    })
    expect(snapshot.unavailable).toEqual([])
  })

  it('marks a section the dashboard could not read as unavailable, not zero', () => {
    const snapshot = buildWidgetSnapshot(source({ degraded: [DEGRADED_SECTION.due] }), NOW)
    expect(snapshot.unavailable).toEqual(['due'])
  })

  it('maps the streak and agenda failures to their rows', () => {
    const snapshot = buildWidgetSnapshot(source({ degraded: ['streak', 'agenda'] }), NOW)
    expect(snapshot.unavailable).toEqual(['streak', 'next'])
  })

  it('keeps an unknown degraded section name out of the widget', () => {
    expect(buildWidgetSnapshot(source({ degraded: ['quest'] }), NOW).unavailable).toEqual([])
  })

  it('never publishes a negative or fractional count', () => {
    const snapshot = buildWidgetSnapshot(
      source({ dueCount: -3, xpToday: 12.7, focusMinutesToday: Number.NaN }),
      NOW,
    )
    expect(snapshot.dueCount).toBe(0)
    expect(snapshot.xpToday).toBe(12)
    expect(snapshot.focusMinutesToday).toBe(0)
  })

  it('publishes a null next row for an empty agenda', () => {
    expect(buildWidgetSnapshot(source({ agenda: [] }), NOW).next).toBeNull()
  })

  it('publishes zeroes for a payload with no streak at all', () => {
    const snapshot = buildWidgetSnapshot(source({ streak: null }), NOW)
    expect(snapshot.streakCurrent).toBe(0)
    expect(snapshot.streakBest).toBe(0)
  })
})

describe('pickWidgetNext', () => {
  it('keeps a lesson title, which is the learner’s own words', () => {
    expect(pickWidgetNext([{ kind: 'lesson', title: 'Cell respiration' }])).toEqual({
      kind: 'lesson',
      title: 'Cell respiration',
    })
  })

  it('keeps an exam title', () => {
    expect(pickWidgetNext([{ kind: 'exam', title: 'Biology midterm' }])).toEqual({
      kind: 'exam',
      title: 'Biology midterm',
    })
  })

  it('drops app copy, so the widget can translate the row itself', () => {
    expect(pickWidgetNext([{ kind: 'journal', title: 'Review 12 due cards' }])).toEqual({
      kind: 'journal',
      title: null,
    })
  })

  it('drops a blank title', () => {
    expect(pickWidgetNext([{ kind: 'lesson', title: '   ' }])).toEqual({
      kind: 'lesson',
      title: null,
    })
  })

  it('is null with no agenda', () => {
    expect(pickWidgetNext(undefined)).toBeNull()
  })
})

describe('isWidgetSnapshot', () => {
  it('accepts what buildWidgetSnapshot produces', () => {
    expect(isWidgetSnapshot(buildWidgetSnapshot(source(), NOW))).toBe(true)
  })

  it('rejects a snapshot from a shape the renderer does not know', () => {
    expect(isWidgetSnapshot({ ...buildWidgetSnapshot(source(), NOW), version: 99 })).toBe(false)
    expect(isWidgetSnapshot(null)).toBe(false)
    expect(isWidgetSnapshot({ publishedAt: NOW.toISOString() })).toBe(false)
  })
})
