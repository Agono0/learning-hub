/**
 * Planning time zones: zone validation, day keys in a named zone, the real
 * length of a day (DST and travel), and exams that live in another zone
 * (spec 19/18 PLN-270..272).
 *
 * AS-BUILT: `streaks.ts` has `localDayKey(date, offsetMinutes)` for a fixed
 * offset, which cannot express a named zone across a DST change. This module
 * resolves a NAMED IANA zone with `Intl`, which every supported runtime has, and
 * never stores anything: stored instants stay UTC, only their display moves
 * (PLN-270 rule 6). Pure functions, no clock reads: callers pass the instant.
 */

const DAY_MS = 86_400_000

/** Is `zone` a zone this runtime knows? (PLN-270 rule 7) */
export function isValidZone(zone: string): boolean {
  if (typeof zone !== 'string' || zone.trim() === '') return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** Common zones offered as "nearest listed zone" when a typed zone is unknown. */
export const COMMON_ZONES: readonly string[] = [
  'UTC',
  'Africa/Cairo',
  'Africa/Lagos',
  'Africa/Johannesburg',
  'Europe/London',
  'Europe/Paris',
  'Europe/Istanbul',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
  'America/Sao_Paulo',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
]

/** Edit distance, small strings only. */
function distance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
  return dp[a.length]![b.length]!
}

/**
 * The listed zone closest to what the person typed, by name. Looks at the city
 * part first so "Cairo" and "Kairo" both land on Africa/Cairo. Returns null when
 * nothing is plausibly close, so the UI offers the list rather than a bad guess.
 */
export function nearestZone(input: string, zones: readonly string[] = COMMON_ZONES): string | null {
  const q = input.trim().toLowerCase().replace(/\s+/g, '_')
  if (q === '') return null
  let best: { zone: string; d: number } | null = null
  for (const z of zones) {
    const city = z.split('/').pop()!.toLowerCase()
    const d = Math.min(distance(q, city), distance(q, z.toLowerCase()))
    if (best === null || d < best.d) best = { zone: z, d }
  }
  if (!best) return null
  const city = best.zone.split('/').pop()!.length
  return best.d <= Math.max(2, Math.floor(city / 3)) ? best.zone : null
}

interface Parts {
  y: number
  m: number
  d: number
  h: number
  min: number
  s: number
}

/** Wall-clock parts of an instant in a zone. */
function partsIn(zone: string, ms: number): Parts {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const o: Record<string, number> = {}
  for (const p of f.formatToParts(new Date(ms)))
    if (p.type !== 'literal') o[p.type] = Number(p.value)
  return { y: o.year!, m: o.month!, d: o.day!, h: o.hour!, min: o.minute!, s: o.second! }
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

/** Day key (YYYY-MM-DD) of an instant in a named zone. A repeated or skipped hour never changes the count of days. */
export function dayKeyInZone(instant: Date | string | number, zone: string): string {
  const p = partsIn(zone, new Date(instant).getTime())
  return `${pad(p.y, 4)}-${pad(p.m)}-${pad(p.d)}`
}

/** UTC offset in minutes of a zone at an instant (east positive). */
export function offsetMinutesAt(instant: Date | string | number, zone: string): number {
  const ms = new Date(instant).getTime()
  const p = partsIn(zone, ms)
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s)
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60_000)
}

/** Add `n` calendar days to a day key. */
export function addDayKeys(key: string, n: number): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

/**
 * The instant a wall-clock time happens in a zone. For a time that does not
 * exist (spring forward gap) it resolves to the first instant after the gap; for
 * a repeated time (fall back) it resolves to the first occurrence.
 * (The gap rule shifts the time forward by the gap: 01:30 becomes 02:30 local.)
 */
export function instantAtWallClock(zone: string, dayKeyStr: string, hh = 0, mm = 0): Date {
  const [y, m, d] = dayKeyStr.split('-').map(Number) as [number, number, number]
  const guess = Date.UTC(y, m - 1, d, hh, mm, 0)
  // Two passes handle offsets that change between the guess and the answer.
  let ms = guess - offsetMinutesAt(guess, zone) * 60_000
  ms = guess - offsetMinutesAt(ms, zone) * 60_000
  const back = partsIn(zone, ms)
  if (back.h !== hh || back.min !== mm) {
    // The wall-clock time fell in a spring-forward gap. Apply the offset from before the gap
    // (the smaller one), which shifts the time forward by the length of the gap.
    const before = offsetMinutesAt(guess - DAY_MS, zone)
    return new Date(guess - before * 60_000)
  }
  return new Date(ms)
}

/** [start, end) instants of a local day in a zone. */
export function dayBoundsInZone(dayKeyStr: string, zone: string): { start: Date; end: Date } {
  return {
    start: instantAtWallClock(zone, dayKeyStr, 0, 0),
    end: instantAtWallClock(zone, addDayKeys(dayKeyStr, 1), 0, 0),
  }
}

/** Real length of a local day in hours (23 or 25 across DST, 24 otherwise). PLN-271 rules 2, 3 and 7. */
export function dayLengthHours(dayKeyStr: string, zone: string): number {
  const { start, end } = dayBoundsInZone(dayKeyStr, zone)
  return (end.getTime() - start.getTime()) / 3_600_000
}

/** The one-line note for a day that is not 24 hours long, or null (rule 7: nothing for ordinary days). */
export function dayLengthNote(dayKeyStr: string, zone: string): string | null {
  const h = dayLengthHours(dayKeyStr, zone)
  if (h === 24) return null
  const hours = Number.isInteger(h) ? String(h) : h.toFixed(1)
  return `This day is ${hours} hours long in ${zone}.`
}

/**
 * Count each calendar day key once (PLN-271 rule 4): a repeated hour cannot make
 * two streak days. Returns the sorted distinct day keys of the instants.
 */
export function distinctDayKeys(
  instants: readonly (Date | string | number)[],
  zone: string,
): string[] {
  return [...new Set(instants.map((i) => dayKeyInZone(i, zone)))].sort()
}

// ─── Exams in another zone (PLN-272) ────────────────────────────────────────

export interface ExamInstantInput {
  /** Wall-clock date and time in the exam's own zone. */
  date: string
  time: string
  /** Exam zone. null = not stated, treated as the planning zone (rule 7). */
  zone: string | null
}

export interface ExamView {
  /** The countdown target: one instant, so a planning-zone change never moves the exam. */
  instant: Date
  examZone: string
  zoneStated: boolean
  examLocal: { date: string; time: string; zone: string }
  planningLocal: { date: string; time: string; zone: string }
  /** True when the exam falls on a different calendar day in the planning zone (rule 4). */
  differentDay: boolean
  /** Last study day: the day before the exam in the person's own zone (rule 5). */
  lastStudyDay: string
}

function hhmm(ms: number, zone: string): string {
  const p = partsIn(zone, ms)
  return `${pad(p.h)}:${pad(p.min)}`
}

/** Resolve an exam into its instant and both local displays. */
export function resolveExam(exam: ExamInstantInput, planningZone: string): ExamView | null {
  const zone = exam.zone ?? planningZone
  if (!isValidZone(zone) || !isValidZone(planningZone)) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exam.date) || !/^\d{2}:\d{2}$/.test(exam.time)) return null
  const [hh, mm] = exam.time.split(':').map(Number) as [number, number]
  if (hh > 23 || mm > 59) return null
  const instant = instantAtWallClock(zone, exam.date, hh, mm)
  const ms = instant.getTime()
  const examDay = dayKeyInZone(ms, zone)
  const planDay = dayKeyInZone(ms, planningZone)
  return {
    instant,
    examZone: zone,
    zoneStated: exam.zone != null,
    examLocal: { date: examDay, time: hhmm(ms, zone), zone },
    planningLocal: { date: planDay, time: hhmm(ms, planningZone), zone: planningZone },
    differentDay: examDay !== planDay,
    lastStudyDay: addDayKeys(planDay, -1),
  }
}

/** Whole and fractional time left to the exam instant. Never negative. */
export function countdownTo(
  instant: Date,
  now: Date,
): { days: number; hours: number; minutes: number; past: boolean } {
  const diff = instant.getTime() - now.getTime()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, past: true }
  return {
    days: Math.floor(diff / DAY_MS),
    hours: Math.floor((diff % DAY_MS) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    past: false,
  }
}

// ─── Reminders stored as wall clock plus zone (PLN-273) ─────────────────────

export interface WallClockReminder {
  time: string
  zone: string
}

/** The instant the reminder fires on a given local day. Switching zone keeps the wall clock and moves the instant. */
export function reminderInstant(r: WallClockReminder, dayKeyStr: string): Date | null {
  if (!isValidZone(r.zone) || !/^\d{2}:\d{2}$/.test(r.time)) return null
  const [hh, mm] = r.time.split(':').map(Number) as [number, number]
  return instantAtWallClock(r.zone, dayKeyStr, hh, mm)
}

/** Switch the planning zone: the wall clock stays, the zone changes, the instants move (rule 7). */
export function switchReminderZone(
  r: WallClockReminder,
  newZone: string,
): WallClockReminder | null {
  if (!isValidZone(newZone)) return null
  return { time: r.time, zone: newZone }
}

/** Is the reminder inside quiet hours in its own zone? Wall-clock strings, overnight ranges allowed. */
export function inQuietHours(time: string, quietStart: string, quietEnd: string): boolean {
  if (quietStart === quietEnd) return false
  return quietStart < quietEnd
    ? time >= quietStart && time < quietEnd
    : time >= quietStart || time < quietEnd
}
