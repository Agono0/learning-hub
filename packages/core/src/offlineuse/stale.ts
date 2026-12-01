/**
 * Saying how old what you are reading is (OFS-005).
 *
 * Offline, a page can be a day old and look exactly like a fresh one. Any surface that may be showing
 * stored data says when it was last updated, in words, offers a refresh, and says plainly that the
 * device is offline. When the time is not known it says that, rather than guessing "just now".
 *
 * What it does not do: it does not format a locale's date. It gives the bucket and the parameters; the
 * formatter owns the words, and the zone comes from the reader's own settings.
 */

/** How old the data is, in the buckets the interface distinguishes. */
export type StalenessBucket = 'fresh' | 'hour' | 'day' | 'week' | 'older' | 'unknown'

/** The freshness of one surface. */
export interface Staleness {
  bucket: StalenessBucket
  /** Whole units for the bucket, or null when unknown. */
  units: number | null
}

/** The boundaries, in milliseconds. */
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

/**
 * How old a timestamp is (rules 1 and 4).
 *
 * A missing timestamp is `unknown`, not fresh: the rule is no guessing, and "updated just now" on data
 * that was never fetched is the worst thing this label can say.
 */
export function staleness(lastUpdatedAt: number | null, now: number): Staleness {
  if (lastUpdatedAt === null || !Number.isFinite(lastUpdatedAt))
    return { bucket: 'unknown', units: null }
  const age = Math.max(0, now - lastUpdatedAt)
  if (age < HOUR) return { bucket: 'fresh', units: Math.floor(age / MINUTE) }
  if (age < DAY) return { bucket: 'hour', units: Math.floor(age / HOUR) }
  if (age < WEEK) return { bucket: 'day', units: Math.floor(age / DAY) }
  return { bucket: 'older', units: Math.floor(age / WEEK) }
}

/** The label key for a bucket. */
export function stalenessLabelKey(bucket: StalenessBucket): string {
  switch (bucket) {
    case 'fresh':
      return 'a16.offline.stale.fresh'
    case 'hour':
      return 'a16.offline.stale.hours'
    case 'day':
      return 'a16.offline.stale.days'
    case 'week':
      return 'a16.offline.stale.days'
    case 'older':
      return 'a16.offline.stale.weeks'
    case 'unknown':
      return 'a16.offline.stale.unknown'
  }
}

/** What the label says, with its parameters (rule 1). */
export function stalenessLabel(staleness: Staleness): {
  key: string
  params: { units: number } | Record<string, never>
} {
  if (staleness.units === null) return { key: stalenessLabelKey(staleness.bucket), params: {} }
  return { key: stalenessLabelKey(staleness.bucket), params: { units: staleness.units } }
}

/** True when the surface must offer a refresh (rule 2). */
export function needsRefresh(staleness: Staleness): boolean {
  return staleness.bucket !== 'fresh'
}

/** The line that says the device is offline beside the time (rule 3). */
export function offlineLabel(online: boolean): { key: string } | null {
  return online ? null : { key: 'a16.offline.label.offline' }
}

/** The zone the time is shown in, which is the reader's own, never the server's (rule 5). */
export function zoneLabel(timeZone: string): { key: string; params: { zone: string } } {
  return { key: 'a16.offline.stale.zone', params: { zone: timeZone } }
}
