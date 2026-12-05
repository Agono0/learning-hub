/**
 * Tutor availability windows (spec SOC-1101). Pure rules. A window is a weekday, a start and an
 * end in minutes from midnight, in the tutor's zone. Windows roll forward weekly, and learners
 * see occurrences converted to their own zone with the tutor's zone named.
 */

export const MAX_WINDOWS_PER_TUTOR = 20
export const MIN_WINDOW_MINUTES = 30

/** 0 is Sunday, like `Date#getUTCDay`. */
export interface AvailabilityWindow {
  id: string
  weekday: number
  startMin: number
  endMin: number
}

export type WindowError =
  | { code: 'bad_time' }
  | { code: 'too_short'; minMinutes: number }
  | { code: 'overlap'; withId: string }
  | { code: 'too_many'; max: number }

export function validateWindow(
  candidate: Omit<AvailabilityWindow, 'id'>,
  existing: AvailabilityWindow[],
): WindowError | null {
  const { weekday, startMin, endMin } = candidate
  if (
    !Number.isInteger(weekday) ||
    weekday < 0 ||
    weekday > 6 ||
    !Number.isInteger(startMin) ||
    !Number.isInteger(endMin) ||
    startMin < 0 ||
    endMin > 24 * 60 ||
    endMin <= startMin
  ) {
    return { code: 'bad_time' }
  }
  if (endMin - startMin < MIN_WINDOW_MINUTES) {
    return { code: 'too_short', minMinutes: MIN_WINDOW_MINUTES }
  }
  if (existing.length >= MAX_WINDOWS_PER_TUTOR) {
    return { code: 'too_many', max: MAX_WINDOWS_PER_TUTOR }
  }
  const clash = existing.find(
    (w) => w.weekday === weekday && startMin < w.endMin && w.startMin < endMin,
  )
  return clash ? { code: 'overlap', withId: clash.id } : null
}

/** Offset in minutes of `zone` from UTC at the given instant. */
function offsetMinutes(zone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(at))
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return Math.round((asUtc - Math.floor(at / 1000) * 1000) / 60_000)
}

/** The UTC instant of a wall clock time in `zone`. Settles across a clock change. */
export function zonedWallToUtc(
  year: number,
  month: number,
  day: number,
  minutes: number,
  zone: string,
): number {
  const naive = Date.UTC(year, month - 1, day, 0, minutes)
  let guess = naive - offsetMinutes(zone, naive) * 60_000
  guess = naive - offsetMinutes(zone, guess) * 60_000
  return guess
}

export interface Occurrence {
  windowId: string
  startsAt: number
  endsAt: number
  tutorZone: string
}

/**
 * Concrete occurrences of the windows inside [from, to). Windows already past are not offered,
 * and each week rolls forward from the same wall clock time in the tutor's zone.
 */
export function occurrences(
  windows: AvailabilityWindow[],
  tutorZone: string,
  from: number,
  to: number,
  paused = false,
): Occurrence[] {
  if (paused) return []
  const out: Occurrence[] = []
  const day = 86_400_000
  for (let t = from - day; t < to + day; t += day) {
    const local = new Intl.DateTimeFormat('en-US', {
      timeZone: tutorZone,
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(new Date(t))
    const g = (k: string) => local.find((p) => p.type === k)!.value
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'))
    for (const w of windows) {
      if (w.weekday !== wd) continue
      const startsAt = zonedWallToUtc(
        Number(g('year')),
        Number(g('month')),
        Number(g('day')),
        w.startMin,
        tutorZone,
      )
      const endsAt = startsAt + (w.endMin - w.startMin) * 60_000
      if (
        endsAt > from &&
        startsAt < to &&
        !out.some((o) => o.windowId === w.id && o.startsAt === startsAt)
      ) {
        out.push({ windowId: w.id, startsAt, endsAt, tutorZone })
      }
    }
  }
  return out.sort((a, b) => a.startsAt - b.startsAt)
}

export type AvailabilityLabel = 'available' | 'paused' | 'none_stated'

/** A paused tutor reads as no availability; no windows reads as none stated, not unavailable. */
export function availabilityLabel(
  windows: AvailabilityWindow[],
  paused: boolean,
): AvailabilityLabel {
  if (paused) return 'paused'
  return windows.length === 0 ? 'none_stated' : 'available'
}

export const AVAILABILITY_LINES: Record<AvailabilityLabel, string> = {
  available: 'Available at the times below.',
  paused: 'This tutor has no availability right now.',
  none_stated: 'This tutor has not stated any times yet. That does not mean they are unavailable.',
}

/** One occurrence as a learner reads it, with the tutor's zone kept beside it (SOC-1101 rule 2). */
export interface ViewerOccurrence extends Occurrence {
  viewerZone: string
  /** The window in the learner's zone, e.g. "Mon 12 Jan, 09:00-10:00". */
  viewerLine: string
  /** The same window in the tutor's zone. */
  tutorLine: string
}

/** True when the runtime knows the zone; an unknown zone would otherwise throw while rendering. */
export function knownZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** The range as a reader of `locale` sees it: the day and the clock in their language. */
function rangeIn(zone: string, startsAt: number, endsAt: number, locale: string): string {
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: zone,
  })
  const clock = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: zone,
  })
  return `${day.format(new Date(startsAt))}, ${clock.format(new Date(startsAt))}-${clock.format(
    new Date(endsAt),
  )}`
}

/**
 * The occurrences as a learner in `viewerZone` reads them. An unknown viewer zone falls back to
 * the tutor's zone instead of throwing, so a bad header never empties the list.
 */
export function viewerOccurrences(
  list: Occurrence[],
  viewerZone: string,
  locale: string,
): ViewerOccurrence[] {
  return list.map((o) => {
    const zone = knownZone(viewerZone) ? viewerZone : o.tutorZone
    return {
      ...o,
      viewerZone: zone,
      viewerLine: rangeIn(zone, o.startsAt, o.endsAt, locale),
      tutorLine: rangeIn(o.tutorZone, o.startsAt, o.endsAt, locale),
    }
  })
}

/** The sentence beside a window: the learner's clock first, the tutor's zone named after it. */
export function windowStatement(o: ViewerOccurrence): string {
  return `${o.viewerLine} your time, ${o.tutorLine} tutor time (${o.tutorZone}).`
}
