/**
 * Degraded mode and the marketplace kill switch (spec 07.03 MKT-207).
 *
 * The marketplace can be switched off server side without a client release. Browsing and publishing
 * stop with one clear reason, installed designs keep working, nothing installed is deleted, and a
 * publish in progress keeps its payload so the person can retry when it comes back.
 */
export const STATUS_CACHE_MS = 5 * 60 * 1000
export const MAX_STATUS_FAILURES = 2

export interface KillSwitch {
  enabled: boolean
  /** A short reason code the client shows in plain words. */
  reason: 'maintenance' | 'incident' | 'review' | null
  changedBy: string
  changedAt: number
}

export interface StatusAnswer {
  status: 200 | 503
  body: { enabled: boolean; reason: KillSwitch['reason'] }
}

/** Rules 1 and 5: every library route reads the flag; when it is off the answer is 503 with a reason. */
export function statusAnswer(flag: KillSwitch): StatusAnswer {
  return {
    status: flag.enabled ? 200 : 503,
    body: { enabled: flag.enabled, reason: flag.reason },
  }
}

export interface CachedStatus {
  flag: KillSwitch
  fetchedAt: number
  failures: number
}

/** Rule 2: the client keeps the answer for five minutes. */
export function statusFresh(cached: CachedStatus, now: number): boolean {
  return now - cached.fetchedAt < STATUS_CACHE_MS
}

/** Rule 2: after two failed status calls the client stops retrying rather than hammering. */
export function shouldStopAsking(failures: number): boolean {
  return failures >= MAX_STATUS_FAILURES
}

/** Rule 3 and 7: installed items keep working and are never removed because the market is off. */
export function installedItemsWork(_flag: KillSwitch): true {
  return true
}

/** Rule 4: a publish that fails while the market is off keeps its payload for a later retry. */
export interface PendingPublish {
  itemId: string | null
  payload: unknown
  keptAt: number
}

export function keepPayload(payload: unknown, itemId: string | null, now: number): PendingPublish {
  return { itemId, payload, keptAt: now }
}

/** Rule 6: the admin page shows who changed the flag and when. */
export function describeChange(flag: KillSwitch): string {
  return `${flag.enabled ? 'enabled' : 'disabled'} by ${flag.changedBy} at ${new Date(
    flag.changedAt,
  ).toISOString()}`
}
