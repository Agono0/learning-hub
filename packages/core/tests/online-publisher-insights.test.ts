/** What a publisher may see about their own themes (MKT-800, MKT-801). */
import { describe, expect, it } from 'vitest'
import {
  DELAY_MS,
  MIN_BUCKET,
  MIN_COHORT,
  RETENTION_NOTE_KEY,
  optOut,
  publisherScope,
  publisherSeries,
  retention,
  retentionAfterRemoval,
  retentionInRanking,
  type Cohort,
  type DailyCounts,
} from '../src/online/publisher-insights'

const NOW = Date.parse('2026-12-01T12:00:00Z')

function row(day: string, overrides: Partial<DailyCounts> = {}): DailyCounts {
  return {
    themeId: 'calm',
    day,
    installs: 9,
    updates: 6,
    removals: 5,
    activeInstalls: 40,
    ...overrides,
  }
}

describe('daily series', () => {
  it('masks any bucket under five and labels it', () => {
    const series = publisherSeries([row('2026-11-29', { installs: 2 })], 'calm', NOW)
    expect(series.buckets[0].installs).toBe(null)
    expect(series.buckets[0].masked).toBe(true)
    expect(series.buckets[0].label).toBe('under_five')
    expect(MIN_BUCKET).toBe(5)
  })

  it('shows a bucket that clears the threshold', () => {
    const series = publisherSeries([row('2026-11-29')], 'calm', NOW)
    expect(series.buckets[0]).toMatchObject({
      installs: 9,
      updates: 6,
      removals: 5,
      activeInstalls: 40,
    })
    expect(series.buckets[0].label).toBe(null)
  })

  it('hides a day that is inside the 24 hour delay', () => {
    const today = new Date(NOW).toISOString().slice(0, 10)
    const series = publisherSeries([row(today)], 'calm', NOW)
    expect(series.buckets).toEqual([])
    expect(series.visibleUntil).toBe(new Date(NOW - DELAY_MS).toISOString().slice(0, 10))
  })

  it('keeps active installs distinct rather than deriving them from the other counters', () => {
    const series = publisherSeries(
      [row('2026-11-29', { installs: 10, removals: 9, activeInstalls: 77 })],
      'calm',
      NOW,
    )
    expect(series.buckets[0].activeInstalls).toBe(77)
  })

  it('says a window is empty instead of drawing a zero line', () => {
    const series = publisherSeries([], 'calm', NOW)
    expect(series.empty).toBe(true)
    expect(series.emptyKey).toBe('publisher.insights.emptyWindow')
  })

  it('only returns the theme asked for', () => {
    const series = publisherSeries(
      [row('2026-11-29'), row('2026-11-29', { themeId: 'other' })],
      'calm',
      NOW,
    )
    expect(series.buckets).toHaveLength(1)
  })

  it('scopes a publisher to their own themes', () => {
    expect(publisherScope('key-1', 'key-1')).toBe(true)
    expect(publisherScope('key-1', 'key-2')).toBe(false)
  })
})

describe('retention', () => {
  const cohort = (week: string, installs: number): Cohort => ({
    week,
    installs,
    retained: {
      7: Math.round(installs / 2),
      30: Math.round(installs / 4),
      90: Math.round(installs / 10),
    },
  })

  it('shows whole percents for a big enough cohort', () => {
    expect(retention([cohort('2026-W40', 40)])).toEqual([
      { week: '2026-W40', day7: 50, day30: 25, day90: 10, hidden: false },
    ])
  })

  it('hides a cohort under twenty installs', () => {
    expect(retention([cohort('2026-W40', MIN_COHORT - 1)])).toEqual([
      { week: '2026-W40', day7: null, day30: null, day90: null, hidden: true },
    ])
  })

  it('says how the number is computed, in a key shown beside it', () => {
    expect(RETENTION_NOTE_KEY).toBe('publisher.insights.retentionNote')
  })

  it('never feeds a ranking', () => {
    expect(retentionInRanking()).toBe(false)
  })

  it('opting out keeps past cohorts and covers every theme', () => {
    const result = optOut({
      cohorts: [cohort('2026-W40', 40), cohort('2026-W48', 40)],
      optedOutAtWeek: '2026-W44',
    })
    expect(result.pastCohortsKept).toBe(true)
    expect(result.futureCohortsExcluded).toBe(true)
    expect(result.appliesToAllThemes).toBe(true)
    expect(result.cohorts.map((entry) => entry.week)).toEqual(['2026-W40'])
  })

  it('stops adding cohorts after a theme is removed', () => {
    const rows = retention([cohort('2026-W40', 40), cohort('2026-W41', 40), cohort('2026-W42', 40)])
    expect(retentionAfterRemoval(rows, '2026-W41').length).toBe(3)
    expect(retentionAfterRemoval(rows, '2026-W40', 1).length).toBe(2)
  })
})
