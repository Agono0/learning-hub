/**
 * The bridge between the settings registry and the notice rules in
 * `@learning-hub/core/notifications` (spec 08 file 34, AMB-3201 to AMB-3206).
 *
 * The rules already existed and nothing read them: `notice.quiet-enabled`,
 * `notice.quiet-start`, `notice.quiet-end` and `notice.break-reminder` were
 * declared with defaults and never consulted, so the quiet-hours control
 * suppressed nothing. This module turns stored values into the shapes those
 * rules take, so the behaviour and the control cannot drift apart again.
 *
 * These rules used to live in `focus/session-notices.ts`, and this module read
 * them there. That file is gone: everything below comes from `notifications/*`,
 * which is the shape the spec rules now have and the one the screen reads.
 *
 * Pure on purpose: the hooks in `use-notice-policy` only read settings and
 * hand them here, so every decision is testable without a browser.
 */

import {
  DEFAULT_NOTICE_SETTINGS,
  type NoticeSettings,
} from '@learning-hub/core/notifications/catalogue'
import { DEFAULT_QUIET_HOURS } from '@learning-hub/core/notifications/quiet-hours'

/** The quiet window in the shape the settings store keeps it, in minutes from midnight. */
export interface QuietWindow {
  enabled: boolean
  startMin: number
  endMin: number
}

/** Stored booleans, in the shape the notice rules expect. Security is always on. */
export function noticeSettingsFrom(stored: {
  breakReminder?: boolean | null
  sessionEnd?: boolean | null
  syncFailure?: boolean | null
}): NoticeSettings {
  return {
    'break-reminder': stored.breakReminder ?? DEFAULT_NOTICE_SETTINGS['break-reminder'],
    'session-end': stored.sessionEnd ?? DEFAULT_NOTICE_SETTINGS['session-end'],
    'sync-failure': stored.syncFailure ?? DEFAULT_NOTICE_SETTINGS['sync-failure'],
    security: true,
  }
}

/**
 * The stored quiet window, in minutes from midnight. Missing or out-of-range
 * values fall back to the defaults rather than to a window nobody asked for.
 */
export function quietWindowFrom(stored: {
  enabled?: boolean | null
  startMin?: number | null
  endMin?: number | null
}): QuietWindow {
  const startOk =
    typeof stored.startMin === 'number' && stored.startMin >= 0 && stored.startMin <= 1439
  const endOk = typeof stored.endMin === 'number' && stored.endMin >= 0 && stored.endMin <= 1439
  return {
    enabled: stored.enabled === true,
    startMin: startOk ? (stored.startMin as number) : DEFAULT_QUIET_HOURS.startMinute,
    endMin: endOk ? (stored.endMin as number) : DEFAULT_QUIET_HOURS.endMinute,
  }
}

/** Local minutes from midnight: the window follows the device clock, not UTC. */
export function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

/**
 * Minutes from midnight as an `HH:MM` value for a time input, and back. The
 * registry stores minutes; the control speaks `HH:MM`. A malformed or
 * out-of-range time is refused rather than coerced to midnight.
 */
export function minutesToTime(minutes: number): string {
  const m = Number.isFinite(minutes) ? Math.max(0, Math.min(1439, Math.round(minutes))) : 0
  const hh = String(Math.floor(m / 60)).padStart(2, '0')
  const mm = String(m % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function timeToMinutes(value: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}
