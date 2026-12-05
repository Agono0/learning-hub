/**
 * The plan as an iCalendar file, and back (spec 19.8 PLN-170 and PLN-175, 19.26 PLN-332).
 *
 * `buildPlanIcs` writes the plan's own shape and nothing else: blocks, exam sittings, deadlines
 * and repeating blocks with their exceptions. No session record, card answer, note or exam-day
 * checklist is an input, so none can be in the file. `parsePlanIcs` reads such a file back into
 * the same shapes, with the counts a preview needs.
 *
 * - Every event has an id built from the item's own id (`plan-block-12@learning-hub`), never from
 *   its title, the date of the export or anything about the person. A second export, or an
 *   updated file imported over an old one, replaces the event instead of duplicating it.
 * - A timed block is written as a UTC instant. An all-day item is written as a date, never as a
 *   midnight instant. The calendar names the planning zone for display (`X-WR-TIMEZONE`).
 * - A repeating block is written with its zone and a VTIMEZONE, so it stays on its wall clock
 *   across a daylight change. A skipped occurrence is a cancelled override and an edited one is an
 *   override with the same id, so the exception travels with the series.
 * - The file is capped at `MAX_PLAN_EVENTS` events. Over the cap nothing is written and the
 *   refusal offers a day range that fits.
 * - Text is escaped by the helper `toICS` uses. Long lines are folded at 75 octets of UTF-8, never
 *   inside a character, which `toICS`'s own fold does not guarantee for Arabic text.
 *
 * Pure module: the caller supplies the clock and the rows, and the file is never stored.
 */
import { icsContentLine, icsEscapeText, icsUnescapeText, icsUnfoldLines, nextDay } from '../ics'
import {
  addDaysToDayKey,
  dayKeyInZone,
  diffDayKeys,
  instantFromWall,
  isValidZone,
  parseDayKey,
  wallClockInZone,
} from '../time-prefs/zone'
import { resolveWall, zoneTransitions } from './dst'
import { MAX_EXCEPTIONS_PER_SERIES } from '../study-plan-rules/calendar-rules'
import {
  completeException,
  normalizeExceptions,
  occurrenceDays,
  splitAtCap,
  weekdayOfDay,
  type PlanSeries,
  type PlanSeriesException,
} from './recurrence-exceptions'

/** Rule 4 of PLN-170: the most events one file holds (`proposal`). */
export const MAX_PLAN_EVENTS = 5000

/** A file larger than this is refused unread (PLN-333 rule 3, `proposal`). */
export const MAX_PLAN_ICS_BYTES = 5 * 1024 * 1024

/** How many years of zone rules a repeating block's VTIMEZONE carries past the series start. */
const ZONE_RULE_YEARS = 6

export type PlanItemKind = 'block' | 'exam' | 'deadline' | 'event'

/** One plan item with a day. `startMinute` null means all day. */
export interface PlanIcsItem {
  id: string | number
  kind: PlanItemKind
  title: string
  /** YYYY-MM-DD in the planning zone. */
  day: string
  startMinute: number | null
  minutes: number | null
}

export interface BuildPlanIcsInput {
  items: readonly PlanIcsItem[]
  series?: readonly PlanSeries[]
  exceptions?: readonly PlanSeriesException[]
  /** The planning zone: names the display zone and resolves wall times. */
  zone: string
  /** Optional day range, inclusive. Items and series outside it are left out and counted. */
  from?: string
  to?: string
  /** The clock for DTSTAMP, passed in. */
  now: Date
  cap?: number
  calendarName?: string
}

export interface PlanIcsSkipped {
  /** A block with no start time: it cannot be an event, so it is counted instead. */
  untimed: number
  /** A day that is not a day, or a start or length that is not a time. */
  invalid: number
  outOfRange: number
}

export type BuildPlanIcsResult =
  | {
      ok: true
      text: string
      /** VEVENT count, overrides included. */
      events: number
      skipped: PlanIcsSkipped
      /** Series that were split because they held more exceptions than the cap allows. */
      splitSeries: number
      /** Exceptions left out because they fall outside their series, with the count. */
      exceptionsDropped: number
    }
  | {
      ok: false
      reason: 'over_cap'
      total: number
      cap: number
      /** The largest day range from the first event that fits under the cap. */
      suggestedRange: { from: string; to: string }
    }
  | { ok: false; reason: 'bad_zone' | 'bad_range' }

const ENCODER = new TextEncoder()
const octetsOf = (text: string): number => ENCODER.encode(text).length

/**
 * Fold one content line at 75 octets (RFC 5545 section 3.1): the first line holds up to 75, each
 * continuation starts with one space and holds up to 74 more. Counted in UTF-8 octets and cut
 * only between code points, so Arabic text and surrogate pairs are never split.
 */
export function foldPlanLine(line: string): string {
  if (octetsOf(line) <= 75) return line
  const parts: string[] = []
  let current = ''
  let octets = 0
  let limit = 75
  for (const ch of line) {
    const n = octetsOf(ch)
    if (octets + n > limit) {
      parts.push(current)
      current = ' '
      octets = 1
      limit = 75
    }
    current += ch
    octets += n
  }
  parts.push(current)
  return parts.join('\r\n')
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0')

/** Ids go into a UID: keep letters, digits and a few separators, drop everything else. */
function uidPart(id: string | number): string {
  return String(id)
    .replace(/[^A-Za-z0-9._~-]/g, '_')
    .slice(0, 80)
}

export function planItemUid(kind: PlanItemKind, id: string | number): string {
  return `plan-${kind}-${uidPart(id)}@learning-hub`
}

export function planSeriesUid(id: string): string {
  return `plan-series-${uidPart(id)}@learning-hub`
}

function utcStamp(d: Date): string {
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
}

/** `YYYYMMDDTHHMM00` for a wall time, rolling a minute past midnight into the next day. */
function wallStamp(day: string, minute: number): string {
  let d = day
  let m = minute
  while (m >= 1440) {
    d = addDaysToDayKey(d, 1)
    m -= 1440
  }
  return `${d.replaceAll('-', '')}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`
}

const isDay = (v: unknown): v is string => typeof v === 'string' && parseDayKey(v) !== null
const isMinute = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1440
const isLength = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) > 0 && (v as number) <= 1440

const WEEKDAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const

function offsetText(eastMinutes: number): string {
  const sign = eastMinutes < 0 ? '-' : '+'
  const a = Math.abs(eastMinutes)
  return `${sign}${pad(Math.floor(a / 60))}${pad(a % 60)}`
}

/**
 * A VTIMEZONE for `zone` that lists every offset change from `fromYear` for `years` years as an
 * explicit RDATE, so a client needs no rule table of its own to place a repeating block.
 */
export function vtimezoneLines(
  zone: string,
  fromYear: number,
  years: number = ZONE_RULE_YEARS,
): string[] {
  const changes = []
  for (let y = fromYear; y < fromYear + years; y++) changes.push(...zoneTransitions(zone, y))
  const first = changes[0]
  const baseEast = first
    ? first.fromOffsetMinutes
    : (() => {
        const w = wallClockInZone(new Date(Date.UTC(fromYear, 0, 1)), zone)
        return Math.round(
          (Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) - Date.UTC(fromYear, 0, 1)) /
            60_000,
        )
      })()
  const lines = [
    'BEGIN:VTIMEZONE',
    `TZID:${zone}`,
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    `TZOFFSETFROM:${offsetText(baseEast)}`,
    `TZOFFSETTO:${offsetText(baseEast)}`,
    'END:STANDARD',
  ]
  for (const c of changes) {
    const at = new Date(c.at)
    const local = new Date(at.getTime() + c.fromOffsetMinutes * 60_000)
    const kind = c.direction === 'forward' ? 'DAYLIGHT' : 'STANDARD'
    lines.push(
      `BEGIN:${kind}`,
      `DTSTART:${utcStamp(local).replace(/Z$/, '')}`,
      `TZOFFSETFROM:${offsetText(c.fromOffsetMinutes)}`,
      `TZOFFSETTO:${offsetText(c.toOffsetMinutes)}`,
      `RDATE:${utcStamp(local).replace(/Z$/, '')}`,
      `END:${kind}`,
    )
  }
  lines.push('END:VTIMEZONE')
  return lines
}

function firstOccurrence(series: PlanSeries): string | null {
  const end = series.endDay ?? addDaysToDayKey(series.startDay, 6)
  const days = occurrenceDays(series, series.startDay, end)
  return days[0] ?? null
}

interface Built {
  lines: string[]
  /** The day the event sits on, for the cap's range suggestion. */
  day: string
}

function itemEvent(item: PlanIcsItem, zone: string, stamp: string): Built {
  const uid = planItemUid(item.kind, item.id)
  const lines = ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp}`]
  if (item.startMinute === null) {
    const d = item.day.replaceAll('-', '')
    lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${nextDay(d)}`)
  } else {
    const start = resolveWall(zone, item.day, item.startMinute).instant
    const end = new Date(start.getTime() + (item.minutes ?? 0) * 60_000)
    lines.push(`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`)
  }
  lines.push(`SUMMARY:${icsEscapeText(item.title)}`, 'END:VEVENT')
  return { lines, day: item.day }
}

function seriesEvents(
  series: PlanSeries,
  exceptions: readonly PlanSeriesException[],
  stamp: string,
  range: { from?: string; to?: string },
): Built[] | null {
  const first = firstOccurrence(series)
  if (first === null) return null
  const uid = planSeriesUid(series.id)
  const z = series.zone
  const days = [...series.weekdays].sort((a, b) => a - b)
  const rule = [`FREQ=WEEKLY`, `BYDAY=${days.map((d) => WEEKDAY_CODES[d]).join(',')}`]
  if (series.endDay !== null) {
    rule.push(`UNTIL=${utcStamp(resolveWall(z, series.endDay, series.startMinute).instant)}`)
  }
  const master: string[] = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${z}:${wallStamp(first, series.startMinute)}`,
    `DTEND;TZID=${z}:${wallStamp(first, series.startMinute + series.minutes)}`,
    `RRULE:${rule.join(';')}`,
    `SUMMARY:${icsEscapeText(series.title)}`,
    'END:VEVENT',
  ]
  const out: Built[] = [{ lines: master, day: first }]
  for (const raw of exceptions) {
    const e = completeException(series, raw)
    const inRange =
      (range.from === undefined || diffDayKeys(range.from, e.occurrenceDay) >= 0) &&
      (range.to === undefined || diffDayKeys(e.occurrenceDay, range.to) >= 0)
    if (!inRange) continue
    const lines = [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `RECURRENCE-ID;TZID=${z}:${wallStamp(e.occurrenceDay, series.startMinute)}`,
    ]
    if (e.kind === 'skipped') {
      lines.push(
        `DTSTART;TZID=${z}:${wallStamp(e.occurrenceDay, series.startMinute)}`,
        `DTEND;TZID=${z}:${wallStamp(e.occurrenceDay, series.startMinute + series.minutes)}`,
        'STATUS:CANCELLED',
      )
    } else {
      const day = e.replacementDay as string
      const start = e.replacementStartMinute as number
      const len = e.replacementMinutes as number
      lines.push(
        `DTSTART;TZID=${z}:${wallStamp(day, start)}`,
        `DTEND;TZID=${z}:${wallStamp(day, start + len)}`,
      )
    }
    lines.push(`SUMMARY:${icsEscapeText(series.title)}`, 'END:VEVENT')
    out.push({ lines, day: e.kind === 'edited' ? (e.replacementDay as string) : e.occurrenceDay })
  }
  return out
}

/** Build the plan file, or refuse with a reason. Never throws on bad rows: it counts them. */
export function buildPlanIcs(input: BuildPlanIcsInput): BuildPlanIcsResult {
  if (!isValidZone(input.zone)) return { ok: false, reason: 'bad_zone' }
  const { from, to } = input
  if (
    (from !== undefined && !isDay(from)) ||
    (to !== undefined && !isDay(to)) ||
    (from && to && diffDayKeys(from, to) < 0)
  ) {
    return { ok: false, reason: 'bad_range' }
  }
  const cap = input.cap ?? MAX_PLAN_EVENTS
  const stamp = utcStamp(input.now)
  const skipped: PlanIcsSkipped = { untimed: 0, invalid: 0, outOfRange: 0 }
  const built: Built[] = []
  const zonesUsed = new Map<string, number>()

  for (const item of input.items) {
    const badTime =
      item.startMinute !== null &&
      (!isMinute(item.startMinute) || (item.minutes !== null && !isLength(item.minutes)))
    if (!isDay(item.day) || badTime) {
      skipped.invalid += 1
      continue
    }
    if (item.kind === 'block' && item.startMinute === null) {
      skipped.untimed += 1
      continue
    }
    if (item.startMinute !== null && item.minutes === null) {
      skipped.invalid += 1
      continue
    }
    if ((from && diffDayKeys(from, item.day) < 0) || (to && diffDayKeys(item.day, to) < 0)) {
      skipped.outOfRange += 1
      continue
    }
    built.push(itemEvent(item, input.zone, stamp))
  }

  let splitSeries = 0
  let exceptionsDropped = 0
  for (const s of input.series ?? []) {
    const valid =
      isDay(s.startDay) &&
      (s.endDay === null || isDay(s.endDay)) &&
      isMinute(s.startMinute) &&
      isLength(s.minutes) &&
      isValidZone(s.zone) &&
      s.weekdays.length > 0 &&
      s.weekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    if (!valid) {
      skipped.invalid += 1
      continue
    }
    const overlaps =
      (from === undefined || s.endDay === null || diffDayKeys(from, s.endDay) >= 0) &&
      (to === undefined || diffDayKeys(s.startDay, to) >= 0)
    if (!overlaps) {
      skipped.outOfRange += 1
      continue
    }
    const norm = normalizeExceptions(s, input.exceptions ?? [])
    exceptionsDropped += norm.droppedOutOfSpan + norm.droppedNotAnOccurrence
    const parts = splitAtCap(s, norm.kept, MAX_EXCEPTIONS_PER_SERIES)
    splitSeries += parts.length - 1
    for (const part of parts) {
      const evs = seriesEvents(part.series, part.exceptions, stamp, { from, to })
      if (evs === null) {
        skipped.invalid += 1
        continue
      }
      built.push(...evs)
      zonesUsed.set(
        s.zone,
        Math.min(zonesUsed.get(s.zone) ?? 9999, Number(part.series.startDay.slice(0, 4))),
      )
    }
  }

  if (built.length > cap) {
    const days = built.map((b) => b.day).sort()
    const firstDay = days[0]
    let fit = firstDay
    for (let i = 0; i < cap && i < days.length; i++) fit = days[i]
    // The cap-th event may share its day with later ones: back up to the last day that fits whole.
    while (days.filter((d) => d <= fit).length > cap && fit > firstDay)
      fit = addDaysToDayKey(fit, -1)
    return {
      ok: false,
      reason: 'over_cap',
      total: built.length,
      cap,
      suggestedRange: { from: firstDay, to: fit },
    }
  }

  built.sort((a, b) => a.day.localeCompare(b.day))
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Learning HUB//Study Planner//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${icsEscapeText(input.calendarName ?? 'Learning HUB plan')}`,
    `X-WR-TIMEZONE:${input.zone}`,
  ]
  for (const [zone, year] of [...zonesUsed].sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(...vtimezoneLines(zone, year))
  }
  for (const b of built) lines.push(...b.lines)
  lines.push('END:VCALENDAR')
  return {
    ok: true,
    text: lines.map(foldPlanLine).join('\r\n') + '\r\n',
    events: built.length,
    skipped,
    splitSeries,
    exceptionsDropped,
  }
}

// ── Reading a plan file back ───────────────────────────────────────────────────────────────

export interface PlanIcsPreview {
  singles: number
  series: number
  /** Exceptions attached to a series. */
  exceptions: number
  /** Overrides whose series is not in the file: kept as single blocks when edited. */
  orphanExceptions: number
  /** Cancelled overrides whose series is not in the file: nothing to show a gap in, so dropped. */
  orphanCancelled: number
  /** Exceptions outside their series' span or on a day it does not occur. */
  droppedExceptions: number
  /** Repeat rules this reader does not carry (not weekly, a count, an interval): imported once. */
  unsupportedRules: number
  /** Events that could not be read at all. */
  unreadable: number
}

export type ParsePlanIcsResult =
  | { ok: false; reason: 'too_large' | 'not_a_calendar' }
  | {
      ok: true
      items: PlanIcsItem[]
      series: PlanSeries[]
      exceptions: PlanSeriesException[]
      preview: PlanIcsPreview
    }

interface RawEvent {
  props: Map<string, { params: string; value: string }>
  exdates: string[]
}

interface Moment {
  day: string
  minute: number | null
  /** The zone the wall clock was read in. */
  zone: string
  /** The real instant, or null for an all-day date. */
  instant: Date | null
}

function toMoment(
  value: string,
  params: string,
  fallbackZone: string,
  zoneOverride?: string,
): Moment | null {
  const v = value.trim()
  if (/^\d{8}$/.test(v) || /VALUE\s*=\s*DATE(?!\+|-|T)/i.test(params)) {
    if (!/^\d{8}$/.test(v)) return null
    const day = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`
    return parseDayKey(day) ? { day, minute: null, zone: fallbackZone, instant: null } : null
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(v)
  if (!m) return null
  const [y, mo, d, h, mi] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])]
  if (!parseDayKey(`${m[1]}-${m[2]}-${m[3]}`) || h > 23 || mi > 59) return null
  if (m[7] === 'Z') {
    const at = new Date(Date.UTC(y, mo - 1, d, h, mi))
    const zone = zoneOverride ?? fallbackZone
    const w = wallClockInZone(at, zone)
    return {
      day: `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}`,
      minute: w.hour * 60 + w.minute,
      zone,
      instant: at,
    }
  }
  const tz = /TZID\s*=\s*(?:"([^"]+)"|([^;:]+))/i.exec(params)
  const named = (tz?.[1] ?? tz?.[2] ?? '').trim()
  const zone = isValidZone(named) ? named : (zoneOverride ?? fallbackZone)
  return {
    day: `${m[1]}-${m[2]}-${m[3]}`,
    minute: h * 60 + mi,
    zone,
    instant: instantFromWall(zone, y, mo, d, h, mi),
  }
}

function minutesBetween(a: Moment, b: Moment | null): number | null {
  if (!a.instant || !b || !b.instant) return null
  const n = Math.round((b.instant.getTime() - a.instant.getTime()) / 60_000)
  return n > 0 ? n : null
}

/** `plan-block-12@learning-hub` gives its kind and id back; any other uid is kept whole. */
function idFromUid(uid: string): { kind: PlanItemKind | 'series' | null; id: string } {
  const m = /^plan-(block|exam|deadline|series)-(.+)@learning-hub$/.exec(uid)
  return m ? { kind: m[1] as PlanItemKind | 'series', id: m[2] } : { kind: null, id: uidPart(uid) }
}

interface Rule {
  weekdays: number[]
  until: string | null
}

/** A weekly rule this reader carries, or null for anything else. */
function readRule(value: string, zone: string): Rule | null {
  const parts = new Map<string, string>()
  for (const p of value.split(';')) {
    const i = p.indexOf('=')
    if (i > 0) parts.set(p.slice(0, i).toUpperCase(), p.slice(i + 1))
  }
  if (parts.get('FREQ')?.toUpperCase() !== 'WEEKLY') return null
  for (const k of parts.keys()) if (!['FREQ', 'BYDAY', 'UNTIL', 'WKST'].includes(k)) return null
  const weekdays: number[] = []
  for (const code of (parts.get('BYDAY') ?? '').split(',').filter(Boolean)) {
    const i = (WEEKDAY_CODES as readonly string[]).indexOf(code.toUpperCase())
    if (i < 0) return null
    weekdays.push(i)
  }
  let until: string | null = null
  const u = parts.get('UNTIL')
  if (u) {
    const mom = toMoment(u, '', zone)
    if (!mom) return null
    until = mom.day
  }
  return { weekdays, until }
}

/**
 * Read a plan file. Total over untrusted text: it never throws, an event it cannot read is
 * counted, and the text is data, never instructions. Components other than VEVENT and VTIMEZONE
 * are ignored, and nested ones (an alarm inside an event) cannot speak for the event.
 */
export function parsePlanIcs(text: string, opts: { zone: string }): ParsePlanIcsResult {
  if (text.length > MAX_PLAN_ICS_BYTES) return { ok: false, reason: 'too_large' }
  if (!/BEGIN:VCALENDAR/i.test(text)) return { ok: false, reason: 'not_a_calendar' }
  const zone = isValidZone(opts.zone) ? opts.zone : 'UTC'
  const events: RawEvent[] = []
  let current: RawEvent | null = null
  let depth = 0
  let inTimezone = false
  for (const line of icsUnfoldLines(text)) {
    const { name, params, value } = icsContentLine(line)
    if (name === 'BEGIN') {
      const kind = value.toUpperCase()
      if (current) depth += 1
      else if (kind === 'VEVENT') current = { props: new Map(), exdates: [] }
      else if (kind === 'VTIMEZONE') inTimezone = true
      continue
    }
    if (name === 'END') {
      const kind = value.toUpperCase()
      if (current && depth > 0) depth -= 1
      else if (current && kind === 'VEVENT') {
        events.push(current)
        current = null
      } else if (kind === 'VTIMEZONE') inTimezone = false
      continue
    }
    if (!current || depth > 0 || inTimezone || name === '') continue
    if (name === 'EXDATE')
      current.exdates.push(...value.split(',').map((v) => `${params}\u0000${v}`))
    else if (!current.props.has(name)) current.props.set(name, { params, value })
  }

  const preview: PlanIcsPreview = {
    singles: 0,
    series: 0,
    exceptions: 0,
    orphanExceptions: 0,
    orphanCancelled: 0,
    droppedExceptions: 0,
    unsupportedRules: 0,
    unreadable: 0,
  }
  const items: PlanIcsItem[] = []
  const series: PlanSeries[] = []
  const exceptionsOut: PlanSeriesException[] = []

  const titleOf = (e: RawEvent): string =>
    icsUnescapeText(e.props.get('SUMMARY')?.value ?? '').trim()
  const momentsOf = (
    e: RawEvent,
    z: string,
    override?: string,
  ): { start: Moment; end: Moment | null } | null => {
    const s = e.props.get('DTSTART')
    if (!s) return null
    const start = toMoment(s.value, s.params, z, override)
    if (!start) return null
    const en = e.props.get('DTEND')
    return { start, end: en ? toMoment(en.value, en.params, z, start.zone) : null }
  }
  const itemFrom = (
    e: RawEvent,
    uid: string,
    hint: PlanItemKind | 'series' | null,
  ): PlanIcsItem | null => {
    const mo = momentsOf(e, zone)
    const title = titleOf(e)
    if (!mo || !title) return null
    const { id, kind } = idFromUid(uid)
    const k: PlanItemKind =
      hint && hint !== 'series' ? hint : kind && kind !== 'series' ? kind : 'event'
    const start = mo.start.minute === null ? null : mo.start.minute
    return {
      id,
      kind: k,
      title,
      day: mo.start.day,
      startMinute: start,
      minutes: start === null ? null : (minutesBetween(mo.start, mo.end) ?? 60),
    }
  }

  const masters = new Map<string, PlanSeries>()
  const overrides: RawEvent[] = []
  for (const e of events) {
    const uid = e.props.get('UID')?.value.trim() ?? ''
    if (!uid) {
      preview.unreadable += 1
      continue
    }
    if (e.props.has('RECURRENCE-ID')) {
      overrides.push(e)
      continue
    }
    const rruleProp = e.props.get('RRULE')
    if (rruleProp) {
      const mo = momentsOf(e, zone)
      const title = titleOf(e)
      const rule = mo ? readRule(rruleProp.value, mo.start.zone) : null
      if (!mo || !title || mo.start.minute === null) {
        preview.unreadable += 1
        continue
      }
      if (!rule) {
        // Not a weekly rule this reader carries: the event comes in once, its repeats are not guessed.
        preview.unsupportedRules += 1
        const single = itemFrom(e, uid, null)
        if (single) {
          items.push(single)
          preview.singles += 1
        } else preview.unreadable += 1
        continue
      }
      const { id } = idFromUid(uid)
      const s: PlanSeries = {
        id,
        title,
        startDay: mo.start.day,
        endDay: rule.until,
        weekdays: rule.weekdays.length > 0 ? rule.weekdays : [weekdayOfDay(mo.start.day)],
        startMinute: mo.start.minute,
        minutes: minutesBetween(mo.start, mo.end) ?? 60,
        zone: mo.start.zone,
      }
      masters.set(uid, s)
      series.push(s)
      preview.series += 1
      for (const ex of e.exdates) {
        const [p, v] = ex.split('\u0000')
        const mom = toMoment(v, p, s.zone, s.zone)
        if (mom) exceptionsOut.push({ seriesId: s.id, occurrenceDay: mom.day, kind: 'skipped' })
      }
      continue
    }
    const single = itemFrom(e, uid, null)
    if (single) {
      items.push(single)
      preview.singles += 1
    } else preview.unreadable += 1
  }

  for (const o of overrides) {
    const uid = o.props.get('UID')?.value.trim() ?? ''
    const master = masters.get(uid)
    const cancelled = (o.props.get('STATUS')?.value ?? '').trim().toUpperCase() === 'CANCELLED'
    const rid = o.props.get('RECURRENCE-ID')
    if (!rid) continue
    if (!master) {
      if (cancelled) {
        preview.orphanCancelled += 1
        continue
      }
      const single = itemFrom(o, uid, null)
      if (single) {
        items.push(single)
        preview.singles += 1
        preview.orphanExceptions += 1
      } else preview.unreadable += 1
      continue
    }
    const at = toMoment(rid.value, rid.params, master.zone, master.zone)
    if (!at) {
      preview.unreadable += 1
      continue
    }
    if (cancelled) {
      exceptionsOut.push({ seriesId: master.id, occurrenceDay: at.day, kind: 'skipped' })
      continue
    }
    const mo = momentsOf(o, master.zone, master.zone)
    if (!mo || mo.start.minute === null) {
      preview.unreadable += 1
      continue
    }
    exceptionsOut.push({
      seriesId: master.id,
      occurrenceDay: at.day,
      kind: 'edited',
      replacementDay: mo.start.day,
      replacementStartMinute: mo.start.minute,
      replacementMinutes: minutesBetween(mo.start, mo.end) ?? master.minutes,
    })
  }

  const kept: PlanSeriesException[] = []
  for (const s of series) {
    const n = normalizeExceptions(s, exceptionsOut)
    preview.droppedExceptions += n.droppedOutOfSpan + n.droppedNotAnOccurrence
    kept.push(...n.kept.map((e) => completeException(s, e)))
  }
  preview.exceptions = kept.length
  return { ok: true, items, series, exceptions: kept, preview }
}

/** The day the planner's own clock calls `now` in `zone`: the default start of an export range. */
export function exportDayOf(now: Date, zone: string): string {
  return dayKeyInZone(now, zone)
}
