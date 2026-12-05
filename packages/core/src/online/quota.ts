/**
 * Publish quotas and rate limits (spec 07.03 MKT-204).
 *
 * One key cannot flood the library or use it as storage. The counters live in the worker; this
 * module is the pure part: the windows, what counts, and the answer a caller gets with the moment a
 * limit resets so the dialog can say it before the person hits it.
 */
export const LIMITS = {
  /** Rule 1: live items per key, across item types. */
  liveItems: 20,
  /** Rule 1: publishes per hour, updates included (rule 5). */
  publishesPerHour: 5,
  /** Rule 2: new versions per item per day. */
  versionsPerItemPerDay: 10,
  /** Rule 3: stored bytes per key. */
  bytesPerKey: 5 * 1024 * 1024,
  /** Rule 6: bursts in a day before the key is paused. */
  burstsPerDay: 3,
  pauseMs: 24 * 60 * 60 * 1000,
} as const

export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

export interface QuotaState {
  liveItems: number
  /** Publish and update times, newest last. */
  publishTimes: readonly number[]
  /** Version publish times for this item, newest last. */
  versionTimes: readonly number[]
  bytes: number
  /** Times this key hit the hourly limit today. */
  bursts: readonly number[]
  /** Set while the key is paused. */
  pausedUntil: number | null
}

export type QuotaLimit = 'live_items' | 'publishes_per_hour' | 'versions_per_day' | 'bytes'

export interface QuotaRefusal {
  limit: QuotaLimit
  /** When the limit resets, so the dialog can name the time (rule 4). */
  resetAt: number
}

/** Rule 4: a refusal names the limit and its reset time; `null` means the publish may go ahead. */
export function checkPublish(
  state: QuotaState,
  incomingBytes: number,
  now: number,
  limits = LIMITS,
): QuotaRefusal | null {
  if (state.pausedUntil !== null && state.pausedUntil > now) {
    return { limit: 'publishes_per_hour', resetAt: state.pausedUntil }
  }
  if (state.liveItems >= limits.liveItems) {
    return { limit: 'live_items', resetAt: now + DAY_MS }
  }
  const lastHour = state.publishTimes.filter((time) => now - time < HOUR_MS)
  if (lastHour.length >= limits.publishesPerHour) {
    const oldest = Math.min(...lastHour)
    return { limit: 'publishes_per_hour', resetAt: oldest + HOUR_MS }
  }
  const today = state.versionTimes.filter((time) => now - time < DAY_MS)
  if (today.length >= limits.versionsPerItemPerDay) {
    const oldest = Math.min(...today)
    return { limit: 'versions_per_day', resetAt: oldest + DAY_MS }
  }
  if (state.bytes + incomingBytes > limits.bytesPerKey) {
    return { limit: 'bytes', resetAt: now + DAY_MS }
  }
  return null
}

/** Rule 6: the third burst in a day pauses the key for a day, with the reason kept for the notice. */
export function recordBurst(state: QuotaState, now: number, limits = LIMITS): QuotaState {
  const today = [...state.bursts.filter((time) => now - time < DAY_MS), now]
  return {
    ...state,
    bursts: today,
    pausedUntil: today.length >= limits.burstsPerDay ? now + limits.pauseMs : state.pausedUntil,
  }
}

/** Rule 7: what the dialog shows before a publish - items used, bytes used, publishes left. */
export interface QuotaLine {
  itemsUsed: number
  itemsLimit: number
  bytesUsed: number
  bytesLimit: number
  publishesLeft: number
}

export function quotaLine(state: QuotaState, now: number, limits = LIMITS): QuotaLine {
  const lastHour = state.publishTimes.filter((time) => now - time < HOUR_MS).length
  return {
    itemsUsed: state.liveItems,
    itemsLimit: limits.liveItems,
    bytesUsed: state.bytes,
    bytesLimit: limits.bytesPerKey,
    publishesLeft: Math.max(0, limits.publishesPerHour - lastHour),
  }
}
