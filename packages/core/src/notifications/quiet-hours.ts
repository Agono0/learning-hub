/**
 * Notification timing and quiet hours (spec 08 file 34, AMB-3205). One window,
 * held notices shown once or dropped, security notices never held. Relevance is
 * this module's own rule, not the caller's: a notice that stopped mattering is
 * dropped whether or not the window is open.
 */

export interface QuietHours {
  enabled: boolean
  startMinute: number
  endMinute: number
}

/** Rule 1: off by default, one window, on the device clock. */
export const DEFAULT_QUIET_HOURS: QuietHours = {
  enabled: false,
  startMinute: 22 * 60,
  endMinute: 7 * 60,
}

export function isQuiet(hours: QuietHours, minuteOfDay: number): boolean {
  if (!hours.enabled) return false
  if (hours.startMinute <= hours.endMinute) {
    return minuteOfDay >= hours.startMinute && minuteOfDay < hours.endMinute
  }
  return minuteOfDay >= hours.startMinute || minuteOfDay < hours.endMinute
}

/** Rules 2, 3 and 4: held until the window ends, dropped when stale, security never held. */
export function onDue(input: {
  kind: 'break-reminder' | 'session-end' | 'sync-failure' | 'security'
  quiet: boolean
  stillRelevant: boolean
}): { shown: 'now' | 'held' | 'dropped' } {
  // Rule 3 first: a stale notice is dropped window or no window, so a caller
  // that forgets the gate cannot show one. Then rules 2 and 4.
  if (!input.stillRelevant) return { shown: 'dropped' }
  if (!input.quiet) return { shown: 'now' }
  if (input.kind === 'security') return { shown: 'now' }
  return { shown: 'held' }
}

/** Rule 5: quiet hours block speaking, never working. */
export function blocksWork(): false {
  return false
}

/** Rules 6 and 7: per device, never synced, and nothing inferred about sleep. */
export function syncsAcrossDevices(): false {
  return false
}

export function infersSleep(): false {
  return false
}
