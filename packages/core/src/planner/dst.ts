/**
 * Daylight-saving rules for the planner (spec 19.18 PLN-276). A zone that moves its clocks makes
 * one wall-clock hour vanish and another happen twice. The rules here say what a reminder, a
 * quiet-hours window and an exam do inside that hour, and every answer carries the message key
 * the surface shows, so the app states the rule on the day instead of doing it silently.
 *
 * Pure module: real zones through Intl (`time-prefs/zone`), never a fixed offset and never a clock
 * it reads for itself. Callers pass the day and the minute.
 *
 * - A wall time that does not exist fires at the first valid time after it, the moment the clocks jump (rule 1).
 * - A wall time that happens twice fires once, at the first occurrence (rule 2).
 * - Quiet hours keep their wall-clock edges, so the protected period is shorter or longer, and
 *   the length is returned so the app can say so (rule 3).
 * - A zoned day is 23, 24 or 25 hours and still counts once (rule 4, `zonedDayLength`).
 * - An exam is shown with the offset at the exam instant, not the offset at midnight (rule 5).
 * - The year's transitions are listed for the settings screen (rule 6).
 */
import {
  addDaysToDayKey,
  instantFromWall,
  parseDayKey,
  wallClockInZone,
  zoneOffsetMinutes,
} from '../time-prefs/zone'

export type WallKind = 'exact' | 'gap' | 'repeated'

/** A message the surface renders from the catalog, with the values it needs. */
export interface DstNote {
  key: 'pln.dst.gap' | 'pln.dst.repeated' | 'pln.dst.quietShorter' | 'pln.dst.quietLonger'
  params: Record<string, string | number>
}

export interface ResolvedWall {
  /** The instant the wall time resolves to under rules 1 and 2. */
  instant: Date
  kind: WallKind
  requestedMinute: number
  /** The minute of the day the resolved instant reads in the zone. Equals `requestedMinute` unless `kind` is `gap`, where it is the first minute after the skipped hour. */
  actualMinute: number
  /** The note to show on that day, or null on an ordinary day. */
  note: DstNote | null
}

const MS = 60_000

/** `H:MM` from minutes after midnight, 24 hour, for the notes. */
export function dstClockText(minute: number): string {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

function wallMatches(at: Date, zone: string, naive: number): boolean {
  const w = wallClockInZone(at, zone)
  return Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) === naive
}

/** The first instant in `(lo, hi]` where the zone's offset differs from its offset at `lo`, to the minute. */
function transitionInstant(zone: string, lo: Date, hi: Date): Date {
  const base = zoneOffsetMinutes(zone, lo)
  let a = lo.getTime()
  let b = hi.getTime()
  if (zoneOffsetMinutes(zone, hi) === base) return hi
  while (b - a > MS) {
    const mid = a + Math.floor((b - a) / MS / 2) * MS
    if (zoneOffsetMinutes(zone, new Date(mid)) === base) a = mid
    else b = mid
  }
  return new Date(b)
}

/**
 * The instant of `minute` after midnight on `day` in `zone`, and what kind of wall time it is.
 *
 * The two offsets either side of the day decide it. When they agree the wall time is ordinary.
 * When they differ, each offset proposes an instant and the wall time is checked against the zone
 * itself: both proposals read back as the requested wall time (repeated hour), or neither does
 * (skipped hour).
 */
export function resolveWall(zone: string, day: string, minute: number): ResolvedWall {
  const p = parseDayKey(day)
  if (!p) throw new RangeError(`not a day key: ${day}`)
  if (!Number.isInteger(minute) || minute < 0 || minute >= 1440) {
    throw new RangeError(`minute out of range: ${minute}`)
  }
  const naive = Date.UTC(p.year, p.month - 1, p.day, 0, minute)
  const before = zoneOffsetMinutes(zone, new Date(naive - 36 * 60 * MS))
  const after = zoneOffsetMinutes(zone, new Date(naive + 36 * 60 * MS))
  const base = instantFromWall(zone, p.year, p.month, p.day, 0, minute)
  const actualOf = (at: Date): number => {
    const w = wallClockInZone(at, zone)
    return w.hour * 60 + w.minute
  }
  if (before === after) {
    return {
      instant: base,
      kind: 'exact',
      requestedMinute: minute,
      actualMinute: minute,
      note: null,
    }
  }
  const candidates = [before, after]
    .map((off) => new Date(naive + off * MS))
    .filter((c) => wallMatches(c, zone, naive))
    .sort((a, b) => a.getTime() - b.getTime())
  if (candidates.length === 0) {
    // Rule 1: the first valid time after a skipped one is the moment the clocks jump.
    const jump = transitionInstant(
      zone,
      new Date(naive + after * MS),
      new Date(naive + before * MS),
    )
    const actual = actualOf(jump)
    return {
      instant: jump,
      kind: 'gap',
      requestedMinute: minute,
      actualMinute: actual,
      note: {
        key: 'pln.dst.gap',
        params: { requested: dstClockText(minute), actual: dstClockText(actual) },
      },
    }
  }
  if (candidates.length === 2) {
    return {
      instant: candidates[0],
      kind: 'repeated',
      requestedMinute: minute,
      actualMinute: minute,
      note: { key: 'pln.dst.repeated', params: { time: dstClockText(minute) } },
    }
  }
  return {
    instant: candidates[0],
    kind: 'exact',
    requestedMinute: minute,
    actualMinute: minute,
    note: null,
  }
}

/**
 * Every instant a reminder at this wall time fires on `day`. Always exactly one: a skipped time
 * fires once at the first valid time after it, a repeated time fires once at its first
 * occurrence. The array form keeps the "never twice" rule testable as a length.
 */
export function reminderFires(zone: string, day: string, minute: number): Date[] {
  return [resolveWall(zone, day, minute).instant]
}

/** Length of the zoned `day` in minutes: 1380, 1440 or 1500 on a transition day (rule 4). */
export function zonedDayLength(zone: string, day: string): number {
  const p = parseDayKey(day)
  const n = parseDayKey(addDaysToDayKey(day, 1))
  if (!p || !n) throw new RangeError(`not a day key: ${day}`)
  const start = instantFromWall(zone, p.year, p.month, p.day)
  const end = instantFromWall(zone, n.year, n.month, n.day)
  return Math.round((end.getTime() - start.getTime()) / MS)
}

export interface QuietWindowLength {
  /** Minutes the window protects, counted on the real clock. */
  minutes: number
  /** Minutes the window protects on an ordinary night (its wall-clock span). */
  nominalMinutes: number
  note: DstNote | null
}

/**
 * Real length of a quiet-hours window that starts at `startMinute` on `day` and ends at
 * `endMinute` the same day, or the next day when `endMinute <= startMinute`. The wall-clock
 * edges are kept (rule 3), so a night with a transition protects 60 minutes more or fewer.
 */
export function quietWindowLength(
  zone: string,
  day: string,
  startMinute: number,
  endMinute: number,
): QuietWindowLength {
  const wraps = endMinute <= startMinute
  const nominal = wraps ? 1440 - startMinute + endMinute : endMinute - startMinute
  const start = resolveWall(zone, day, startMinute).instant
  const end = resolveWall(zone, wraps ? addDaysToDayKey(day, 1) : day, endMinute).instant
  const minutes = Math.round((end.getTime() - start.getTime()) / MS)
  const delta = minutes - nominal
  const note: DstNote | null =
    delta === 0
      ? null
      : {
          key: delta < 0 ? 'pln.dst.quietShorter' : 'pln.dst.quietLonger',
          params: { minutes, nominal, delta: Math.abs(delta) },
        }
  return { minutes, nominalMinutes: nominal, note }
}

/**
 * `UTC+02:00` for a zone offset as `zoneOffsetMinutes` reports it: minutes to add to the wall
 * clock to get UTC, so Cairo in winter is -120 and its label is `UTC+02:00`.
 */
export function offsetLabel(addToWallMinutes: number): string {
  const offsetMinutes = -addToWallMinutes
  const sign = offsetMinutes < 0 ? '-' : '+'
  const abs = Math.abs(offsetMinutes)
  // A zone offset code (UTC+02:00), like a version string: it stays Latin.
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
}

/** The offset an exam shows: the zone's offset at the exam instant, never at midnight (rule 5). */
/** `offsetMinutes` is east of UTC. */
export function examOffsetAt(
  zone: string,
  instant: Date,
): { offsetMinutes: number; label: string } {
  const offsetMinutes = zoneOffsetMinutes(zone, instant)
  return { offsetMinutes: -offsetMinutes, label: offsetLabel(offsetMinutes) }
}

export interface ZoneTransition {
  /** The instant the clocks moved, to the minute. */
  at: string
  /** Minutes east of UTC before the change (Cairo in winter is 120). */
  fromOffsetMinutes: number
  /** Minutes east of UTC after the change. */
  toOffsetMinutes: number
  direction: 'forward' | 'back'
  /** The zone's own day key the change happens on. */
  localDay: string
  /** Minutes the clock moved, always positive. */
  deltaMinutes: number
}

/**
 * Every offset change of `zone` in calendar `year`, in order (rule 6). Found by comparing the
 * offset at the start of each UTC day, then narrowing the day to the minute, so a zone that
 * moves twice, once or never answers truthfully without a table that goes stale.
 */
export function zoneTransitions(zone: string, year: number): ZoneTransition[] {
  const out: ZoneTransition[] = []
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const DAY = 24 * 60 * MS
  let prev = zoneOffsetMinutes(zone, new Date(start))
  for (let t = start + DAY; t <= end; t += DAY) {
    const here = zoneOffsetMinutes(zone, new Date(t))
    if (here === prev) continue
    let lo = t - DAY
    let hi = t
    while (hi - lo > MS) {
      const mid = lo + Math.floor((hi - lo) / MS / 2) * MS
      if (zoneOffsetMinutes(zone, new Date(mid)) === prev) lo = mid
      else hi = mid
    }
    const w = wallClockInZone(new Date(hi), zone)
    const localDay = `${String(w.year).padStart(4, '0')}-${String(w.month).padStart(2, '0')}-${String(w.day).padStart(2, '0')}`
    out.push({
      at: new Date(hi).toISOString(),
      fromOffsetMinutes: -prev,
      toOffsetMinutes: -here,
      // A bigger add-to-UTC offset means the zone moved west: its clocks went back.
      direction: here < prev ? 'forward' : 'back',
      localDay,
      deltaMinutes: Math.abs(here - prev),
    })
    prev = here
  }
  return out
}

/** The note for `day` in `zone`, or null: what the planner shows on a transition day. */
export function transitionDayNote(zone: string, day: string): ZoneTransition | null {
  const year = Number(day.slice(0, 4))
  return zoneTransitions(zone, year).find((t) => t.localDay === day) ?? null
}
