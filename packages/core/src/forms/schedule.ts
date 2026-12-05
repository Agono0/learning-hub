/**
 * A scheduled opening moment (SOP-001, SOP-002, spec 14.50).
 *
 * A form can be published now and accept responses from a stated moment. Two
 * rules decide the shape of this module:
 *
 * 1. The opening is enforced where submissions are accepted, never only by
 *    hiding the submit button (rule 2). `formPhase` is the one function the
 *    public read and the submit path both call, so the page and the API can
 *    never disagree about whether the form is open.
 * 2. The moment carries its zone (rule 1). It is stored as an instant plus the
 *    zone the owner stated, so "opens Monday 09:00" means the same thing to
 *    every reader, and the owner sees it back in the zone they typed.
 *
 * Opening and closing are independent settings (rule 4): this module adds the
 * opening side only and delegates every closing decision to `closureStatus`,
 * so a form can have one, both or neither.
 *
 * Time zones. `Intl` is the only zone database the server has, so a wall clock
 * time is resolved against it: a time that does not exist (the spring-forward
 * gap) is refused rather than silently moved, and an ambiguous time (the
 * fall-back hour, which happens twice) takes the first occurrence, which is
 * the earlier of the two instants and the one a person setting an opening
 * moment means.
 */
import { FormError, closureStatus, type CloseReason, type Form, type FormState } from './model'

/**
 * Stated limits for a scheduled opening. They exist so a typo is caught at the
 * write path instead of producing a form that opens in 2087 (rule 1's
 * announce-before-enforce discipline applied to the setting itself).
 */
export const OPENING_LIMITS = {
  /** Furthest a scheduled opening may be set ahead: one year, in days. */
  maxAheadDays: 366,
  /** Longest zone name accepted; IANA names are far shorter, so this is a guard. */
  maxZoneChars: 64,
} as const

/**
 * A zone the runtime can actually resolve (rule 1). A made-up zone is refused
 * at the write path: storing it would leave a form whose moment can never be
 * shown, which is worse than refusing the setting.
 */
export function assertTimeZone(zone: string): string {
  const value = zone.trim()
  if (!value || value.length > OPENING_LIMITS.maxZoneChars)
    throw new FormError('invalid_timezone', 'The time zone is not valid')
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
  } catch {
    throw new FormError('invalid_timezone', `Unknown time zone: ${value}`)
  }
  return value
}

/** A wall clock reading with no zone attached: what a datetime-local input sends. */
export interface WallClock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

/** The wall clock a zone shows at one instant. */
function wallClockAt(instant: Date, zone: string): WallClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instant)
  const read = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  // Some ICU builds print midnight as hour 24 on the 24-hour clock.
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
  }
}

/**
 * The zone's offset at one instant, in milliseconds. The wall clock a zone
 * shows is compared against the same reading taken as if it were UTC; the
 * difference is the offset. Minutes are the precision that matters here and
 * the input is truncated to the minute so a stray second never leaks in.
 */
function offsetMsAt(instant: Date, zone: string): number {
  const wall = wallClockAt(instant, zone)
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute)
  const truncated = Math.floor(instant.getTime() / 60000) * 60000
  return asUtc - truncated
}

/**
 * Resolve a wall clock reading in a zone to an instant (ISO UTC).
 *
 * Two passes: the first guess uses the offset at the naive instant, the second
 * corrects across a daylight-saving boundary. A third would only matter in a
 * zone that changes offset twice inside one hour, which no zone does. The
 * result is checked against the reading it came from, so a time the zone skips
 * is refused instead of being moved by an hour.
 */
export function resolveOpeningInstant(wall: WallClock, zone: string): string {
  const naive = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute)
  let instant = naive - offsetMsAt(new Date(naive), zone)
  instant = naive - offsetMsAt(new Date(instant), zone)
  const resolved = wallClockAt(new Date(instant), zone)
  if (
    resolved.year !== wall.year ||
    resolved.month !== wall.month ||
    resolved.day !== wall.day ||
    resolved.hour !== wall.hour ||
    resolved.minute !== wall.minute
  )
    throw new FormError(
      'nonexistent_local_time',
      'That clock time does not exist in this time zone (the clock skips it)',
    )
  return new Date(instant).toISOString()
}

/** Parse `YYYY-MM-DDTHH:mm` (a datetime-local value), refusing a date that does not exist. */
export function parseWallClock(value: string): WallClock {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim())
  if (!match)
    throw new FormError('invalid_opening', 'The opening moment is not a valid date and time')
  const wall: WallClock = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  }
  if (wall.hour > 23 || wall.minute > 59)
    throw new FormError('invalid_opening', 'The opening moment is not a valid date and time')
  // A round trip catches 31 February and the like, which Date.UTC would roll
  // into March without complaint.
  const check = new Date(Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute))
  if (
    check.getUTCFullYear() !== wall.year ||
    check.getUTCMonth() !== wall.month - 1 ||
    check.getUTCDate() !== wall.day
  )
    throw new FormError('invalid_opening', 'That date does not exist')
  return wall
}

/**
 * The instant for an owner's wall clock reading in their stated zone, with the
 * stated limits applied. `now` is passed in so the rule is testable.
 */
export function openingInstantFrom(wallClock: string, zone: string, now: string): string {
  assertTimeZone(zone)
  const instant = resolveOpeningInstant(parseWallClock(wallClock), zone)
  const ahead = Date.parse(instant) - Date.parse(now)
  if (ahead <= 0) throw new FormError('opening_in_past', 'The opening moment has already passed')
  if (ahead > OPENING_LIMITS.maxAheadDays * 86_400_000)
    throw new FormError('opening_too_far', 'The opening moment is more than a year away')
  return instant
}

/**
 * A window that can never open is refused (rule 4's independence applied
 * honestly): opening and closing are separate settings, but a closing moment
 * before the opening moment means the form would open and shut in the same
 * breath, which is always a mistake rather than an intention.
 */
export function assertWindowOrder(opensAt: string | null, closesAt: string | null): void {
  if (!opensAt || !closesAt) return
  if (Date.parse(closesAt) <= Date.parse(opensAt))
    throw new FormError('window_order', 'The closing moment must be after the opening moment')
}

/** The moment as people read it: date, time and the zone, in the form's language. */
export function formatOpeningMoment(instant: string, zone: string, language: string): string {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return ''
  const locale = language === 'ar' ? 'ar-EG' : 'en-GB'
  try {
    // Explicit fields rather than dateStyle/timeStyle: the zone name cannot be
    // asked for alongside those two styles, and the zone is the point here.
    return new Intl.DateTimeFormat(locale, {
      timeZone: zone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date)
  } catch {
    // A stored zone the runtime no longer knows still shows a moment rather
    // than nothing; the ISO form is honest about what it cannot localize.
    return date.toISOString()
  }
}

/**
 * The `datetime-local` value a zone shows at one instant: what the owner's
 * input is filled with when they reopen the setting. Reading it back through
 * the same zone is what keeps the shown moment and the stored instant honest.
 */
export function wallClockValue(instant: string, zone: string): string {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return ''
  try {
    const wall = wallClockAt(date, zone)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${wall.year}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}`
  } catch {
    return ''
  }
}

/** What a form is doing right now, as the public read and the submit path see it. */
export type FormPhase = 'scheduled' | 'open' | 'closed'

export interface PhaseResult {
  phase: FormPhase
  /** Why the form refuses responses; null while open or before the opening. */
  reason: CloseReason | null
  /** Milliseconds until the opening, for the owner's "time to go" line (rule 3). */
  opensInMs: number | null
}

/**
 * The one place that decides whether a form accepts a response. A draft or a
 * broken form is never open; a scheduled form is not open yet; everything else
 * is the closing rules' call (FRS-008), which stay exactly as they were.
 */
export function formPhase(
  form: Pick<Form, 'state' | 'opensAt' | 'closesAt' | 'maxResponses' | 'closedReason' | 'settings'>,
  acceptedCount: number,
  now: string,
): PhaseResult {
  if (form.state !== 'published')
    return {
      phase: 'closed',
      reason:
        form.state === 'closed' || form.state === 'broken' ? (form.closedReason ?? 'switch') : null,
      opensInMs: null,
    }
  if (form.opensAt !== null) {
    const wait = Date.parse(form.opensAt) - Date.parse(now)
    if (wait > 0) return { phase: 'scheduled', reason: null, opensInMs: wait }
  }
  const closure = closureStatus(form, acceptedCount, now)
  return closure.open
    ? { phase: 'open', reason: null, opensInMs: null }
    : { phase: 'closed', reason: closure.reason, opensInMs: null }
}

/**
 * The "time to go" line, in the coarsest unit that still reads as a countdown
 * (rule 3). Rounded up, so a form that opens in 90 seconds never says "in 1
 * minute" and then sits shut.
 */
export function timeToOpening(opensInMs: number): {
  unit: 'minutes' | 'hours' | 'days'
  value: number
} {
  const minutes = Math.max(1, Math.ceil(opensInMs / 60_000))
  if (minutes < 60) return { unit: 'minutes', value: minutes }
  const hours = Math.ceil(minutes / 60)
  if (hours < 48) return { unit: 'hours', value: hours }
  return { unit: 'days', value: Math.ceil(hours / 24) }
}

/** Whether a form's stored state is one a public visitor may see at all. */
export function isPubliclyVisible(state: FormState): boolean {
  return state === 'published' || state === 'closed'
}
