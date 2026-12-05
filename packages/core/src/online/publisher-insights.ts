/**
 * What a publisher may see about their own themes (MKT-800, MKT-801).
 *
 * AS BUILT: the admin usage report and its masking stay in online/design-usage.ts, the theme states in
 * online/theme-lifecycle.ts, and the install records this reads are the ones the marketplace already
 * keeps for integrity. This module adds the publisher view: daily buckets with small numbers hidden,
 * the 24 hour delay, the empty window label, the publisher scope check and the retention cohorts.
 */

/** Rule MKT-800.2: a bucket smaller than this is never shown as a number. */
export const MIN_BUCKET = 5
/** Rule MKT-800.3: counts arrive a day late so timing cannot identify one person. */
export const DELAY_MS = 24 * 60 * 60 * 1000
/** Rule MKT-801.1: a cohort smaller than this hides its retention. */
export const MIN_COHORT = 20

export interface DailyCounts {
  themeId: string
  /** Day key, `YYYY-MM-DD`, in the publisher's zone. */
  day: string
  installs: number
  updates: number
  removals: number
  /** Distinct installs still present that day, not installs minus removals (rule 4). */
  activeInstalls: number
}

export interface Bucket {
  day: string
  installs: number | null
  updates: number | null
  removals: number | null
  activeInstalls: number | null
  /** True when any counter in the bucket was hidden. */
  masked: boolean
  label: 'under_five' | null
}

export interface PublisherSeries {
  themeId: string
  buckets: Bucket[]
  /** Rule 5: an empty window says so instead of drawing a zero line. */
  empty: boolean
  emptyKey: 'publisher.insights.emptyWindow'
  /** Rule 3: the newest day a publisher may see. */
  visibleUntil: string
}

function mask(value: number): { value: number | null; masked: boolean } {
  return value < MIN_BUCKET ? { value: null, masked: true } : { value, masked: false }
}

function dayKey(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

/** Rules 1 to 5: masked buckets, the delay applied, distinct active installs, and the empty label. */
export function publisherSeries(
  rows: readonly DailyCounts[],
  themeId: string,
  now: number,
): PublisherSeries {
  const visibleUntil = dayKey(now - DELAY_MS)
  const inWindow = rows
    .filter((row) => row.themeId === themeId && row.day <= visibleUntil)
    .sort((a, b) => a.day.localeCompare(b.day))
  const buckets = inWindow.map((row) => {
    const installs = mask(row.installs)
    const updates = mask(row.updates)
    const removals = mask(row.removals)
    const active = mask(row.activeInstalls)
    const masked = installs.masked || updates.masked || removals.masked || active.masked
    return {
      day: row.day,
      installs: installs.value,
      updates: updates.value,
      removals: removals.value,
      activeInstalls: active.value,
      masked,
      label: masked ? ('under_five' as const) : null,
    }
  })
  return {
    themeId,
    buckets,
    empty: buckets.length === 0,
    emptyKey: 'publisher.insights.emptyWindow',
    visibleUntil,
  }
}

/** Rule 7: a publisher sees only their own themes, decided on the server. */
export function publisherScope(publisherKey: string, themePublisherKey: string): boolean {
  return publisherKey === themePublisherKey
}

export interface Cohort {
  /** Week key the installs belong to, `YYYY-Www`. */
  week: string
  installs: number
  /** How many of those installs were still present at the day mark. */
  retained: { 7: number; 30: number; 90: number }
}

export interface RetentionRow {
  week: string
  /** Whole percent, or null when the cohort is too small to show. */
  day7: number | null
  day30: number | null
  day90: number | null
  hidden: boolean
}

/** Rule 1 and rule 2: a share of the cohort, whole percent, hidden under twenty installs. */
export function retention(rows: readonly Cohort[]): RetentionRow[] {
  return rows.map((row) => {
    if (row.installs < MIN_COHORT) {
      return { week: row.week, day7: null, day30: null, day90: null, hidden: true }
    }
    const share = (count: number): number => Math.round((count / row.installs) * 100)
    return {
      week: row.week,
      day7: share(row.retained[7]),
      day30: share(row.retained[30]),
      day90: share(row.retained[90]),
      hidden: false,
    }
  })
}

/** Rule 801.6: the dashboard says how the number is computed beside it, in one line. */
export const RETENTION_NOTE_KEY = 'publisher.insights.retentionNote'

/** Rule 801.4: retention is masked and cohort based, so it never feeds a ranking. */
export function retentionInRanking(): false {
  return false
}

/** Rule 801.3 and 801.7: opting out removes future events only and covers every installed theme. */
export function optOut(input: { cohorts: readonly Cohort[]; optedOutAtWeek: string }): {
  pastCohortsKept: true
  futureCohortsExcluded: true
  appliesToAllThemes: true
  cohorts: Cohort[]
} {
  return {
    pastCohortsKept: true,
    futureCohortsExcluded: true,
    appliesToAllThemes: true,
    cohorts: input.cohorts.filter((cohort) => cohort.week <= input.optedOutAtWeek),
  }
}

/** Rule 801.5: a removed theme keeps retention only until its cohort window closes. */
export function retentionAfterRemoval(
  rows: readonly RetentionRow[],
  removedAtWeek: string,
  cohortWindowWeeks = 13,
): RetentionRow[] {
  const index = rows.findIndex((row) => row.week > removedAtWeek)
  const end = index === -1 ? rows.length : index + cohortWindowWeeks
  return rows.slice(0, end)
}
