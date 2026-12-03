/**
 * Timing is metadata too (ENC-403). Pure policy: batching, quiet hours, a fixed delivery
 * window and the rounded label, all computed from an explicit device clock. The wake never
 * carries the exact save time, so nothing here returns one.
 */

const MINUTE_MS = 60_000

export type WakeReason = 'ok' | 'off' | 'batched' | 'quiet-hours' | 'window-pending'

export interface WakeDecision {
  send: boolean
  reason: WakeReason
  /** The rounded label a local template shows, never an exact time. */
  label: 'just-now' | 'minutes-ago' | 'hours-ago'
}

/** ENC-403 rule 1: sync notifications are batched into one wake per five minutes at most. */
export const NOTIFICATION_BATCH_MS = 5 * MINUTE_MS

/** ENC-403 rule 2: quiet hours run from 22:00 to 07:00 in the person's local time. */
export const QUIET_START_HOUR = 22
export const QUIET_END_HOUR = 7

/** ENC-403 rule 3: the label is rounded, so a wake does not reveal a save time. */
export function roundedLabel(sinceLastEventMs: number): 'just-now' | 'minutes-ago' | 'hours-ago' {
  if (sinceLastEventMs < MINUTE_MS) return 'just-now'
  return sinceLastEventMs < 60 * MINUTE_MS ? 'minutes-ago' : 'hours-ago'
}

/** True when the local hour falls inside the quiet band, which wraps past midnight. */
export function inQuietHours(localHour: number, quietHoursOff: boolean): boolean {
  if (quietHoursOff) return false
  const hour = ((Math.trunc(localHour) % 24) + 24) % 24
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR
}

export interface WakeInput {
  /** The device clock, passed in; nothing here reads the wall clock (rule 5). */
  now: number
  /** The local hour on the device clock, 0 to 23. */
  localHour: number
  lastWakeAt: number | null
  enabled: boolean
  quietHoursOff: boolean
  deliveryHour: number | null
}

/**
 * Whether this event should produce a wake. Off beats everything (ENC-408 rule 1), then the
 * batch window, then quiet hours, then a fixed delivery window (rule 4). A decision not to
 * send is never a wake of its own, because the vault never announces that nothing happened
 * (rule 6).
 */
export function shouldSendWake(input: WakeInput): WakeDecision {
  if (!input.enabled) return { send: false, reason: 'off', label: 'just-now' }
  if (input.lastWakeAt !== null && input.now - input.lastWakeAt < NOTIFICATION_BATCH_MS)
    return { send: false, reason: 'batched', label: roundedLabel(input.now - input.lastWakeAt) }
  if (inQuietHours(input.localHour, input.quietHoursOff))
    return { send: false, reason: 'quiet-hours', label: 'just-now' }
  if (input.deliveryHour !== null && input.localHour !== input.deliveryHour)
    return { send: false, reason: 'window-pending', label: 'just-now' }
  return { send: true, reason: 'ok', label: 'just-now' }
}

/** ENC-403 rule 4: with a fixed window, every vault wake collapses into that one hour. */
export function withinDeliveryWindow(localHour: number, deliveryHour: number | null): boolean {
  return deliveryHour === null || ((Math.trunc(localHour) % 24) + 24) % 24 === deliveryHour
}

/** ENC-403 rule 3: the wake message carries no save time. */
export function wakeCarriesSaveTime(): false {
  return false
}

/** ENC-403 rule 6: nothing is sent to announce that nothing happened. */
export function sendsEmptyWake(): false {
  return false
}

/** ENC-403 rule 7: batching reduces the timing signal but does not remove it. */
export function batchingRemovesTimingSignal(): false {
  return false
}

/** ENC-403 rule 5: the batch window is measured on the device clock, so drift applies. */
export const BATCH_CLOCK_SOURCE = 'device' as const
