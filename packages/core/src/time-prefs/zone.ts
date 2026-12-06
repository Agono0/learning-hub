/**
 * Named time zones (CAL-004).
 *
 * The old code bucketed days with a raw offset in minutes
 * (`Date#getTimezoneOffset()` semantics). A fixed offset is wrong on the two
 * daylight-change days of a year: the day is 23 or 25 hours long and the
 * offset of "midnight" differs from the offset of "now". A named IANA zone
 * carries the rules, so every function here asks `Intl` for the wall clock
 * in the zone instead of doing offset arithmetic.
 *
 * Conventions kept from the rest of the app:
 * - `zoneOffsetMinutes` returns minutes to ADD to local time to get UTC
 *   (negative east of UTC), the same sign as `Date#getTimezoneOffset()`, so
 *   a caller can still feed the old offset-based helpers when it must.
 * - A day key is a `YYYY-MM-DD` string.
 *
 * A day can start later than midnight (`dayStartHour`, 0..6) for night
 * learners: at 01:30 with a 04:00 day start it is still "yesterday".
 */

/** Most day-start hours a user may pick. Beyond this a "day" stops being a day. */
export const MAX_DAY_START_HOUR = 6

/** The zone used when nothing valid is stored. UTC is always valid. */
export const FALLBACK_ZONE = 'UTC'

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function wallFormatter(zone: string): Intl.DateTimeFormat {
  let f = formatterCache.get(zone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formatterCache.set(zone, f)
  }
  return f
}

/** True when `zone` is an IANA id this runtime understands. */
export function isValidZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || zone.length === 0 || zone.length > 64) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** A stored zone, or the fallback when it is missing or no longer valid. */
export function resolveZone(stored: unknown): string {
  return isValidZone(stored) ? stored : FALLBACK_ZONE
}

/** The zone the device reports right now, or the fallback. */
export function detectDeviceZone(): string {
  try {
    return resolveZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return FALLBACK_ZONE
  }
}

export interface WallClock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

/** The wall clock in `zone` at the instant `at`. */
export function wallClockInZone(at: Date, zone: string): WallClock {
  const parts = wallFormatter(zone).formatToParts(at)
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

/** Minutes to add to the zone's wall clock to get UTC, at the instant `at`. */
export function zoneOffsetMinutes(zone: string, at: Date): number {
  const w = wallClockInZone(at, zone)
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second)
  // Seconds are part of the wall clock, so drop the sub-second part of `at`.
  const real = Math.floor(at.getTime() / 1000) * 1000
  return Math.round((real - asUtc) / 60_000)
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0')

/** `YYYY-MM-DD` of a wall clock. */
export function keyOfWall(w: Pick<WallClock, 'year' | 'month' | 'day'>): string {
  return `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}`
}

/** Parse `YYYY-MM-DD`; null when it is not a real calendar date. */
export function parseDayKey(key: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null
  }
  return { year, month, day }
}

/** Add whole days to a day key. Pure calendar arithmetic, no zone involved. */
export function addDaysToDayKey(key: string, days: number): string {
  const p = parseDayKey(key)
  if (!p) throw new RangeError(`bad day key: ${key}`)
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days))
  return keyOfWall({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() })
}

/** Whole days from key `a` to key `b` (positive when b is later). */
export function diffDayKeys(a: string, b: string): number {
  const pa = parseDayKey(a)
  const pb = parseDayKey(b)
  if (!pa || !pb) throw new RangeError(`bad day key: ${a} / ${b}`)
  return Math.round(
    (Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day)) /
      86_400_000,
  )
}

/** Clamp a stored day-start hour to 0..6 (whole hours). */
export function clampDayStartHour(v: unknown): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : 0
  return Math.min(MAX_DAY_START_HOUR, Math.max(0, n))
}

/**
 * The real instant of a wall-clock time in `zone`.
 *
 * Two passes settle the offset around a daylight change. A wall time that
 * does not exist (clocks jump forward over it) resolves to the instant just
 * after the jump; an ambiguous one (clocks fall back) resolves to the first
 * occurrence. Both are what a person reading a wall clock would mean.
 */
export function instantFromWall(
  zone: string,
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
): Date {
  const naive = Date.UTC(year, month - 1, day, hour, minute)
  let guess = naive + zoneOffsetMinutes(zone, new Date(naive)) * 60_000
  const second = naive + zoneOffsetMinutes(zone, new Date(guess)) * 60_000
  if (second !== guess) guess = second
  // A wall time inside a skipped hour reads back earlier than asked. Move forward by the gap.
  const back = wallClockInZone(new Date(guess), zone)
  const readBack = Date.UTC(back.year, back.month - 1, back.day, back.hour, back.minute)
  if (readBack < naive) guess += naive - readBack
  return new Date(guess)
}

/** The day key `at` falls on in `zone`, honoring the user's day-start hour. */
export function dayKeyInZone(at: Date, zone: string, dayStartHour = 0): string {
  const hours = clampDayStartHour(dayStartHour)
  const w = wallClockInZone(at, zone)
  const key = keyOfWall(w)
  return w.hour < hours ? addDaysToDayKey(key, -1) : key
}

/**
 * The day key of an instant in a zone, stepped by whole calendar days (#2905).
 *
 * This is the one local-day builder. The web had four of its own: three read the device's calendar
 * fields and one stepped by 24-hour slices, which lands on the wrong calendar day in the first hour
 * of a daylight-change week. Stepping a day is calendar arithmetic, so it runs on the key after the
 * zone has been read, never on the instant.
 *
 * `offsetDays` is 0 for the day `at` falls on, -1 for the day before, and so on.
 */
export function localDayKey(
  at: Date | number = Date.now(),
  zone: string = detectDeviceZone(),
  offsetDays = 0,
): string {
  const key = dayKeyInZone(at instanceof Date ? at : new Date(at), zone)
  return offsetDays === 0 ? key : addDaysToDayKey(key, offsetDays)
}

export interface ZonedDayBounds {
  dayKey: string
  /** Start of the day (the day-start hour, local wall time) as an ISO instant. */
  startIso: string
  /** Start of the next day. `end - start` is 23, 24 or 25 hours on a daylight day. */
  endIso: string
  /** Length of this day in minutes: 1380, 1440 or 1500 on a daylight change day. */
  lengthMinutes: number
}

/**
 * Bounds of the zoned day that contains `at`. Replaces
 * `localDayBoundsIso(offsetMinutes)` for callers that hold a zone: the
 * boundary is the wall-clock day start in the zone, so a daylight day is 23
 * or 25 hours long instead of a fixed 24.
 */
export function dayBoundsInZone(at: Date, zone: string, dayStartHour = 0): ZonedDayBounds {
  const hours = clampDayStartHour(dayStartHour)
  const key = dayKeyInZone(at, zone, hours)
  const p = parseDayKey(key)!
  const next = parseDayKey(addDaysToDayKey(key, 1))!
  const start = instantFromWall(zone, p.year, p.month, p.day, hours)
  const end = instantFromWall(zone, next.year, next.month, next.day, hours)
  return {
    dayKey: key,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    lengthMinutes: Math.round((end.getTime() - start.getTime()) / 60_000),
  }
}

/** The wall-clock `HH:MM` of `at` in `zone`. */
export function hhmmInZone(at: Date, zone: string): string {
  const w = wallClockInZone(at, zone)
  return `${pad(w.hour)}:${pad(w.minute)}`
}

/** What the travel banner shows before a zone changes (CAL-004 rule 3). */
export interface ZoneChangePrompt {
  from: string
  to: string
  /** Offset change in minutes at `now`, positive when the new zone is further east. */
  deltaMinutes: number
}

/**
 * The prompt to show when the device zone differs from the saved one, or
 * null. The zone never changes on its own: the UI shows both names and waits
 * for a yes. A dismissed prompt is remembered per detected zone so travel
 * does not nag.
 */
export function zoneChangePrompt(
  saved: string,
  detected: string,
  now: Date,
  dismissedFor: readonly string[] = [],
): ZoneChangePrompt | null {
  if (!isValidZone(saved) || !isValidZone(detected)) return null
  if (saved === detected) return null
  if (dismissedFor.includes(detected)) return null
  const delta = zoneOffsetMinutes(saved, now) - zoneOffsetMinutes(detected, now)
  // Two ids can name the same rules (aliases): nothing to confirm then.
  if (delta === 0 && sameRulesAcrossYear(saved, detected, now)) return null
  return { from: saved, to: detected, deltaMinutes: delta }
}

function sameRulesAcrossYear(a: string, b: string, now: Date): boolean {
  const y = now.getUTCFullYear()
  for (const month of [0, 3, 6, 9]) {
    const at = new Date(Date.UTC(y, month, 15, 12))
    if (zoneOffsetMinutes(a, at) !== zoneOffsetMinutes(b, at)) return false
  }
  return true
}

/** All zone ids this runtime knows, with the fallback always present. */
export function listZones(): string[] {
  let zones: string[] = []
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] })
      .supportedValuesOf
    zones = fn ? fn('timeZone') : []
  } catch {
    zones = []
  }
  return zones.includes('UTC') ? zones : [...zones, 'UTC']
}
