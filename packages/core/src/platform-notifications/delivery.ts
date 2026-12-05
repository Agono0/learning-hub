/**
 * @file delivery.ts
 * @description Delivery rules: focus and DND respect, rate limits, burst collapse, catch-up and
 * alarm degradation (spec 25, PLAT-182, PLAT-515, PLAT-519, PLAT-726, PLAT-729, PLAT-908,
 * PLAT-910, PLAT-912).
 *
 * Pure, no I/O. The app never requests a DND or Focus bypass; user modes win (PLAT-182 rule 1,
 * PLAT-515 rule 1). Quiet-hours behavior is the OS's; no parallel system here (PLAT-182 rule 4).
 */

export type NotificationClass = 'reminder' | 'sync' | 'sharing' | 'account' | 'security' | 'pairing'

/**
 * Whether a class may request time-sensitive classification (PLAT-182 rule 2, PLAT-515 rule 2).
 * Due reminders only; sync and marketing never classify (PLAT-515 rule 3).
 */
export function isTimeSensitiveClass(cls: NotificationClass): boolean {
  return cls === 'reminder'
}

/**
 * Whether a quiet-hours bypass is allowed: only with explicit per-class user opt-in
 * (PLAT-729 rule 3, PLAT-912 rule 2), and never as an app default.
 */
export function mayBypassQuietHours(
  optedInClasses: readonly NotificationClass[],
  cls: NotificationClass,
): boolean {
  return optedInClasses.includes(cls)
}

/** Sync notifications throttle to at most one per hour (PLAT-519 rule 1, proposal). */
export const SYNC_THROTTLE_MS = 60 * 60 * 1000
/** Per-class cap during bursts, with logged drops (PLAT-726 rule 2, proposal). */
export const PER_CLASS_HOURLY_CAP = 5

export type DeliveryDecision = 'post' | 'throttle' | 'drop-logged'

/**
 * Decide whether a notification posts now. Critical classes (security, pairing) bypass caps and
 * document why (PLAT-726 rule 3). Sync throttles to one per hour (PLAT-519 rule 1). Other classes
 * cap per hour; excess drops with a log (PLAT-726 rule 2). Reminders follow the user's schedule;
 * no global cap overrides them (PLAT-519 rule 2).
 */
export function decideDelivery(
  cls: NotificationClass,
  postsInLastHour: number,
  lastSyncPostAt: number | null,
  now: number,
): DeliveryDecision {
  if (cls === 'security' || cls === 'pairing') return 'post'
  if (cls === 'reminder') return 'post'
  if (cls === 'sync') {
    if (lastSyncPostAt !== null && now - lastSyncPostAt < SYNC_THROTTLE_MS) return 'throttle'
    return 'post'
  }
  if (postsInLastHour >= PER_CLASS_HOURLY_CAP) return 'drop-logged'
  return 'post'
}

/**
 * Burst detection collapses similar notifications into one summary (PLAT-726 rule 1). A burst is
 * more than the burst threshold of same-class notifications inside a window.
 */
export const BURST_THRESHOLD = 3

export function shouldCollapseBurst(sameClassInWindow: number): boolean {
  return sameClassInWindow > BURST_THRESHOLD
}

/**
 * Group summaries recompute from live members so resolved items never count (PLAT-725 rule 1).
 * Group keys are stable per class and never include content (PLAT-516 rule 4, PLAT-725 rule 2).
 */
export function groupKey(cls: NotificationClass): string {
  return `lh.${cls}`
}

export function summaryCount(liveMemberCount: number): number {
  return Math.max(0, Math.floor(liveMemberCount))
}

/**
 * Suppressed notifications are never lost: they surface in a catch-up view (PLAT-912 rule 4) and
 * missed alarms recover on next launch with a visible catch-up (PLAT-910 rule 4).
 */
export function suppressedSurface(): 'catch-up-view' {
  return 'catch-up-view'
}

/**
 * Exact-alarm denial degrades to inexact windows with honest copy (PLAT-910 rule 1).
 */
export function alarmScheduleMode(exactAlarmGranted: boolean): 'exact' | 'inexact-explained' {
  return exactAlarmGranted ? 'exact' : 'inexact-explained'
}

/**
 * Delivery metrics honesty: delivered means shown to the user, not handed to the OS (PLAT-908
 * rule 1); test notifications never count (rule 3); focus-filtered and battery-deferred count
 * separately (rule 2).
 */
export type DeliveryOutcome =
  'shown' | 'focus-filtered' | 'battery-deferred' | 'handed-to-os' | 'test'

export function countsAsDelivered(outcome: DeliveryOutcome): boolean {
  return outcome === 'shown'
}
