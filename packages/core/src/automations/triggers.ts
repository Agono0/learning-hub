/**
 * Trigger catalog and schedule math (AUE-002, spec 14.5).
 *
 * The event triggers a rule may pick are the keys of `HubEventMap` that are safe to
 * automate. Billing, identity and audit events are NEVER offered (WHK-006 uses the same
 * exclusion list for webhooks), so one list guards both features.
 */
import type { HubEventMap } from '../events'
import { AutomationError, type DateFieldTrigger, type Schedule, type Trigger } from './model'

/** Event names present in the platform catalog. Typed so a rename breaks the build. */
export const CATALOG_EVENTS = [
  'review.completed',
  'review.batch.completed',
  'streak.updated',
  'streak.broken',
  'card.created',
  'focus.completed',
  'quest.completed',
  'goal.completed',
  'habit.checked',
  'achievement.unlocked',
  'webhook.received',
  'webhook.secret.rotated',
  'webhook.disabled',
  'webhook.enabled',
  'webhook.delivery.replayed',
] as const satisfies readonly (keyof HubEventMap)[]

/** Prefixes never offered to rules or webhooks: money, who-you-are, and the audit trail. */
export const EXCLUDED_EVENT_PREFIXES = [
  'billing.',
  'plan.',
  'identity.',
  'auth.',
  'audit.',
] as const

/** True for an event name that automations and webhooks must refuse. */
export function isExcludedEvent(name: string): boolean {
  return EXCLUDED_EVENT_PREFIXES.some((p) => name.startsWith(p))
}

/** Events a rule can listen to: catalog minus the excluded prefixes. */
export function automatableEvents(): readonly string[] {
  return CATALOG_EVENTS.filter((e) => !isExcludedEvent(e))
}

/** Check the catalog part of a trigger. Throws `AutomationError('trigger_unknown'|'trigger_excluded'|'schedule_invalid')`. */
export function assertValidTrigger(trigger: Trigger): void {
  if (trigger.type === 'event') {
    if (isExcludedEvent(trigger.event))
      throw new AutomationError('trigger_excluded', `${trigger.event} cannot be used as a trigger`)
    if (!(CATALOG_EVENTS as readonly string[]).includes(trigger.event))
      throw new AutomationError('trigger_unknown', `Unknown event: ${trigger.event}`)
  } else if (trigger.type === 'schedule') {
    assertValidSchedule(trigger.schedule)
  } else if (trigger.type === 'date_field') {
    assertValidDateTrigger(trigger)
  }
}

/** Largest offset a date watcher may state, in whole days (ADT-001 rule 6). */
export const MAX_DATE_OFFSET_DAYS = 365

/** Check a date-answer trigger: a form, a field, a whole-day offset in bounds, a real hour. */
export function assertValidDateTrigger(t: DateFieldTrigger): void {
  if (
    typeof t.formId !== 'string' ||
    t.formId === '' ||
    typeof t.field !== 'string' ||
    t.field === ''
  )
    throw new AutomationError('trigger_date', 'A date trigger names a form and a date field')
  if (!Number.isInteger(t.offsetDays) || t.offsetDays < 0 || t.offsetDays > MAX_DATE_OFFSET_DAYS)
    throw new AutomationError(
      'trigger_date',
      `The offset is whole days from 0 to ${MAX_DATE_OFFSET_DAYS}`,
    )
  if (t.direction !== 'before' && t.direction !== 'after')
    throw new AutomationError('trigger_date', 'The direction is before or after')
  if (!Number.isInteger(t.hour) || t.hour < 0 || t.hour > 23)
    throw new AutomationError('trigger_date', 'The hour is 0 to 23')
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

/** Check a schedule: a real zone, a real time, and the field its cadence needs. */
export function assertValidSchedule(s: Schedule): void {
  if (!TIME_RE.test(s.at)) throw new AutomationError('schedule_invalid', 'Time is HH:MM, 24 hour')
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: s.timeZone })
  } catch {
    throw new AutomationError('schedule_invalid', `Unknown time zone: ${s.timeZone}`)
  }
  if (s.every === 'week' && !(Number.isInteger(s.weekday) && s.weekday! >= 0 && s.weekday! <= 6))
    throw new AutomationError('schedule_invalid', 'A weekly schedule needs a weekday 0 to 6')
  if (
    s.every === 'month' &&
    !(Number.isInteger(s.dayOfMonth) && s.dayOfMonth! >= 1 && s.dayOfMonth! <= 31)
  )
    throw new AutomationError('schedule_invalid', 'A monthly schedule needs a day 1 to 31')
}

interface Wall {
  y: number
  m: number
  d: number
  hh: number
  mm: number
  weekday: number
}

/** Wall-clock parts of an instant in a zone, using only Intl (no tz database of our own). */
function wallParts(ms: number, timeZone: string): Wall {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    weekday: 'short',
  }).formatToParts(new Date(ms))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return {
    y: Number(get('year')),
    m: Number(get('month')),
    d: Number(get('day')),
    hh: Number(get('hour')),
    mm: Number(get('minute')),
    weekday: wd,
  }
}

/** The UTC instant at which `zone` shows the given wall time (two-pass offset fix, DST safe). */
export function zonedToUtc(
  y: number,
  m: number,
  d: number,
  hh: number,
  mm: number,
  zone: string,
): number {
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  const w = wallParts(guess, zone)
  const shown = Date.UTC(w.y, w.m - 1, w.d, w.hh, w.mm)
  let result = guess - (shown - guess)
  const w2 = wallParts(result, zone)
  const shown2 = Date.UTC(w2.y, w2.m - 1, w2.d, w2.hh, w2.mm)
  if (shown2 !== guess) result = result - (shown2 - guess)
  return result
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/**
 * The next fire time strictly after `afterMs` (AUE-002 rule 4). Monthly rules on a day the
 * month lacks fire on its last day. A wall time skipped by a DST jump fires at the instant
 * the zone first shows a later time, so a missed local hour never drops the whole day.
 */
export function nextFireAfter(s: Schedule, afterMs: number): number {
  const [hh, mm] = s.at.split(':').map(Number) as [number, number]
  const start = wallParts(afterMs, s.timeZone)
  for (let add = 0; add < 400; add++) {
    const base = new Date(Date.UTC(start.y, start.m - 1, start.d + add))
    const y = base.getUTCFullYear()
    const m = base.getUTCMonth() + 1
    const d = base.getUTCDate()
    if (s.every === 'week' && base.getUTCDay() !== s.weekday) continue
    if (s.every === 'month' && d !== Math.min(s.dayOfMonth!, daysInMonth(y, m))) continue
    const at = zonedToUtc(y, m, d, hh, mm, s.timeZone)
    if (at > afterMs) return at
  }
  throw new AutomationError('schedule_invalid', 'No fire time found within 400 days')
}

/**
 * Fire times missed while the server was down (AUE-002 rule 5): at most ONE catch-up fire,
 * for the latest missed slot, so a long outage never produces a burst. Returns the slot
 * time or null.
 */
export function missedFire(s: Schedule, lastCheckedMs: number, nowMs: number): number | null {
  let latest: number | null = null
  let t = nextFireAfter(s, lastCheckedMs)
  for (let i = 0; i < 1000 && t <= nowMs; i++) {
    latest = t
    t = nextFireAfter(s, t)
  }
  return latest
}
