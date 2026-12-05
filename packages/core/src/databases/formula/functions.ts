/**
 * Function library and value coercion for the formula language (DBS-061).
 *
 * Every function is pure: dates read the injected clock, time zone and week start
 * from `RuntimeOptions`, so results are reproducible in tests and identical on
 * server and device. Nothing here touches storage, the network or the DOM, which
 * is what makes untrusted formulas safe to evaluate (DBS-062).
 */
import {
  FormulaRuntimeError,
  isFormulaDate,
  isFormulaList,
  type FormulaDate,
  type FormulaList,
  type FormulaRelatedRow,
  type FormulaRelationResolver,
  type FormulaRow,
  type FormulaValue,
} from './types'

export interface RuntimeOptions {
  now: number
  timeZone: string
  weekStart: 'monday' | 'sunday' | 'saturday'
  locale: string
  /** The row being evaluated, read by `id`, `created` and `edited` (FN-081 to FN-083). */
  row?: FormulaRow
  /** Related rows for `rel`, `lookup` and `rollup` (FN-084 to FN-086). */
  relations?: FormulaRelationResolver
}

const DATE_UNITS = ['minutes', 'hours', 'days', 'weeks', 'months', 'years'] as const
export type DateUnit = (typeof DATE_UNITS)[number]

function unit(value: FormulaValue): DateUnit {
  if (typeof value !== 'string')
    throw new FormulaRuntimeError('type_error', 'A date unit must be text')
  const text = value.trim().toLowerCase()
  const singular = text.endsWith('s') ? text.slice(0, -1) : text
  const plural = `${singular}s`
  const found = DATE_UNITS.find((u) => u === text || u === plural)
  if (!found) {
    throw new FormulaRuntimeError('value_error', `Unknown date unit ${value}`)
  }
  return found
}

export function toText(value: FormulaValue, options?: RuntimeOptions): string {
  if (value === null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') {
    if (!Number.isFinite(value))
      throw new FormulaRuntimeError('value_error', 'Number is not finite')
    return String(value)
  }
  if (isFormulaDate(value)) return value.start
  if (isFormulaList(value)) {
    return value.items.map((item) => toText(item, options)).join(', ')
  }
  return ''
}

export function toNumber(value: FormulaValue): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value))
      throw new FormulaRuntimeError('value_error', 'Number is not finite')
    return value
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return 0
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      throw new FormulaRuntimeError('type_error', `${JSON.stringify(value)} is not a number`)
    }
    return parsed
  }
  if (typeof value === 'boolean') {
    throw new FormulaRuntimeError('type_error', 'A checkbox has no numeric value')
  }
  throw new FormulaRuntimeError('type_error', 'Expected a number')
}

export function toBoolean(value: FormulaValue): boolean {
  if (typeof value === 'boolean') return value
  if (value === null) return false
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    return !(text === '' || text === 'false' || text === '0' || text === 'no')
  }
  if (isFormulaList(value)) return value.items.length > 0
  return true
}

export function toList(value: FormulaValue): FormulaValue[] {
  if (value === null) return []
  if (isFormulaList(value)) return value.items
  return [value]
}

export function toDate(value: FormulaValue): FormulaDate {
  if (isFormulaDate(value)) return value
  if (typeof value === 'string') return parseDateValue(value)
  throw new FormulaRuntimeError('type_error', 'Expected a date')
}

export function parseDateValue(text: string): FormulaDate {
  const trimmed = text.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const stamp = Date.parse(`${trimmed}T00:00:00Z`)
    if (Number.isFinite(stamp)) return { kind: 'date', start: trimmed, hasTime: false }
  }
  const stamp = Date.parse(trimmed)
  if (Number.isFinite(stamp)) {
    return { kind: 'date', start: new Date(stamp).toISOString(), hasTime: true }
  }
  throw new FormulaRuntimeError('value_error', `${JSON.stringify(text)} is not a date`)
}

function zonedParts(stamp: number, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = formatter.formatToParts(new Date(stamp))
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0')
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
    second: read('second'),
  }
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0')
}

function dayString(year: number, month: number, day: number): string {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`
}

/** Midnight of the calendar day a date falls on, in the runtime time zone. */
export function dayStart(value: FormulaDate, options: RuntimeOptions): string {
  if (!value.hasTime) return value.start.slice(0, 10)
  const parts = zonedParts(Date.parse(value.start), options.timeZone)
  return dayString(parts.year, parts.month, parts.day)
}

function timestampOfDay(day: string): number {
  const stamp = Date.parse(`${day}T00:00:00Z`)
  if (!Number.isFinite(stamp)) throw new FormulaRuntimeError('value_error', 'Invalid date')
  return stamp
}

function fromDayStamp(stamp: number, hasTime: boolean): FormulaDate {
  const iso = new Date(stamp).toISOString()
  if (!hasTime) return { kind: 'date', start: iso.slice(0, 10), hasTime: false }
  return { kind: 'date', start: iso, hasTime: true }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function shiftMonths(day: string, months: number): string {
  const [yearText, monthText, dayText] = day.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const date = Number(dayText)
  const total = year * 12 + (month - 1) + months
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  const clamped = Math.min(date, daysInMonth(nextYear, nextMonth))
  return dayString(nextYear, nextMonth, clamped)
}

export function addToDate(value: FormulaDate, amount: number, dateUnit: DateUnit): FormulaDate {
  if (!Number.isInteger(amount)) {
    throw new FormulaRuntimeError('value_error', 'Date arithmetic needs a whole number')
  }
  if (dateUnit === 'minutes' || dateUnit === 'hours') {
    const millis = amount * (dateUnit === 'minutes' ? 60_000 : 3_600_000)
    const base = value.hasTime ? Date.parse(value.start) : timestampOfDay(value.start)
    return fromDayStamp(base + millis, true)
  }
  const day = value.start.slice(0, 10)
  if (dateUnit === 'days' || dateUnit === 'weeks') {
    const step = dateUnit === 'days' ? amount : amount * 7
    return fromDayStamp(timestampOfDay(day) + step * 86_400_000, value.hasTime)
  }
  if (dateUnit === 'months') return { ...value, start: shiftMonths(day, amount) }
  return { ...value, start: shiftMonths(day, amount * 12) }
}

/** 0 = Sunday through 6 = Saturday, matching the week start convention in settings. */
export function weekdayOf(value: FormulaDate, options: RuntimeOptions): number {
  const day = dayStart(value, options)
  return new Date(timestampOfDay(day)).getUTCDay()
}

function weekStartIndex(options: RuntimeOptions): number {
  if (options.weekStart === 'monday') return 1
  if (options.weekStart === 'saturday') return 6
  return 0
}

export function startOfDate(
  value: FormulaDate,
  dateUnit: DateUnit,
  options: RuntimeOptions,
): FormulaDate {
  const day = dayStart(value, options)
  if (dateUnit === 'days') return { kind: 'date', start: day, hasTime: false }
  if (dateUnit === 'weeks') {
    const offset = (weekdayOf(value, options) - weekStartIndex(options) + 7) % 7
    return fromDayStamp(timestampOfDay(day) - offset * 86_400_000, false)
  }
  if (dateUnit === 'months') return { kind: 'date', start: `${day.slice(0, 7)}-01`, hasTime: false }
  if (dateUnit === 'years')
    return { kind: 'date', start: `${day.slice(0, 4)}-01-01`, hasTime: false }
  throw new FormulaRuntimeError('value_error', 'startOf works on days, weeks, months and years')
}

export function endOfDate(
  value: FormulaDate,
  dateUnit: DateUnit,
  options: RuntimeOptions,
): FormulaDate {
  const start = startOfDate(value, dateUnit, options)
  const next = addToDate(start, 1, dateUnit)
  const lastDay = addToDate(next, -1, 'days')
  return { kind: 'date', start: lastDay.start.slice(0, 10), hasTime: false }
}

export function betweenDates(from: FormulaDate, to: FormulaDate, dateUnit: DateUnit): number {
  const fromStamp = from.hasTime ? Date.parse(from.start) : timestampOfDay(from.start.slice(0, 10))
  const toStamp = to.hasTime ? Date.parse(to.start) : timestampOfDay(to.start.slice(0, 10))
  const diff = toStamp - fromStamp
  switch (dateUnit) {
    case 'minutes':
      return Math.trunc(diff / 60_000)
    case 'hours':
      return Math.trunc(diff / 3_600_000)
    case 'days':
      return Math.trunc(diff / 86_400_000)
    case 'weeks':
      return Math.trunc(diff / (86_400_000 * 7))
    case 'months':
      return Math.trunc(diff / (86_400_000 * 30.4375))
    default:
      return Math.trunc(diff / (86_400_000 * 365.25))
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDateValue(
  value: FormulaDate,
  pattern: string,
  options: RuntimeOptions,
): string {
  const day = dayStart(value, options)
  const [yearText, monthText, dateText] = day.split('-')
  const parts = value.hasTime
    ? zonedParts(Date.parse(value.start), options.timeZone)
    : {
        year: Number(yearText),
        month: Number(monthText),
        day: Number(dateText),
        hour: 0,
        minute: 0,
        second: 0,
      }
  return pattern
    .replace(/YYYY/g, pad(parts.year, 4))
    .replace(/MMM/g, MONTHS[parts.month - 1] ?? '')
    .replace(/MM/g, pad(parts.month))
    .replace(/DD/g, pad(parts.day))
    .replace(/HH/g, pad(parts.hour))
    .replace(/mm/g, pad(parts.minute))
    .replace(/ss/g, pad(parts.second))
}

export function formatValue(
  value: FormulaValue,
  spec: FormulaValue,
  options: RuntimeOptions,
): string {
  if (typeof value === 'number') {
    if (typeof spec === 'number') {
      const decimals = Math.max(0, Math.min(20, Math.trunc(spec)))
      return value.toFixed(decimals)
    }
    if (typeof spec === 'string' && /^0(?:\.0+)?$/.test(spec.trim())) {
      const decimals = spec.includes('.') ? (spec.split('.')[1]?.length ?? 0) : 0
      return value.toFixed(decimals)
    }
    return String(value)
  }
  if (isFormulaDate(value) && typeof spec === 'string' && spec.trim()) {
    return formatDateValue(value, spec, options)
  }
  return toText(value, options)
}

function numbersFrom(args: FormulaValue[]): number[] {
  const out: number[] = []
  for (const arg of args) {
    for (const item of toList(arg)) {
      if (item === null) continue
      out.push(toNumber(item))
    }
  }
  return out
}

/** Decimal places for round-style functions: whole numbers from 0 to 20, default 0. */
function placesOf(value: FormulaValue | undefined): number {
  if (value === undefined || value === null) return 0
  return Math.max(0, Math.min(20, Math.trunc(toNumber(value))))
}

export type FunctionImpl = (args: FormulaValue[], options: RuntimeOptions) => FormulaValue

function textFn(name: string, run: (text: string) => string): FunctionImpl {
  return (args) => {
    if (args.length !== 1) throw new FormulaRuntimeError('value_error', `${name} takes one value`)
    return run(toText(args[0] ?? null))
  }
}

/** Text caps from the function reference (FN-017, FN-018, FN-010). */
const MAX_REPEAT_COUNT = 1000
const MAX_TEXT_LENGTH = 100_000
const MAX_PATTERN_LENGTH = 500
const BAR_CELLS = 10

const THEME_COLORS = new Set([
  'default',
  'gray',
  'brown',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'red',
])

const THEME_WEIGHTS = new Set(['normal', 'medium', 'semibold', 'bold'])

const COMBINING = /[\p{M}\u200d\u{1f3fb}-\u{1f3ff}]/u

/**
 * User-perceived characters (FN-004): extended grapheme clusters through
 * `Intl.Segmenter`, with a combining-mark fallback where it is missing.
 */
function graphemesOf(text: string): number {
  const segmenter = makeSegmenter()
  if (segmenter) return Array.from(segmenter.segment(text)).length
  let count = 0
  for (const char of text) {
    if (count > 0 && COMBINING.test(char)) continue
    count += 1
  }
  return count
}

function makeSegmenter(): { segment(input: string): Iterable<unknown> } | null {
  const ctor = (Intl as unknown as {
    Segmenter?: new (locale: string, options: { granularity: string }) => {
      segment(input: string): Iterable<unknown>
    }
  }).Segmenter
  if (!ctor) return null
  return new ctor('en', { granularity: 'grapheme' })
}

/**
 * Arabic search normalization (FN-020): unify alef forms, ya and alef maksura,
 * ta marbuta and ha, drop tashkeel and tatweel, and map Arabic-Indic digits to
 * ASCII. Idempotent: normalizing twice equals normalizing once.
 */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
}

/** Page link anchors (FN-022): lowercase, accent folded, hyphen separated, Arabic kept. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

function repeatText(value: FormulaValue, countValue: FormulaValue): string {
  const text = toText(value)
  const count = Math.trunc(toNumber(countValue))
  if (!Number.isFinite(count) || count < 0) {
    throw new FormulaRuntimeError('value_error', 'repeat needs a whole number of repetitions')
  }
  if (count > MAX_REPEAT_COUNT) {
    throw new FormulaRuntimeError(
      'value_error',
      `repeat is capped at ${MAX_REPEAT_COUNT} repetitions`,
    )
  }
  const result = text.repeat(count)
  if (result.length > MAX_TEXT_LENGTH) {
    throw new FormulaRuntimeError(
      'value_error',
      `repeat would make more than ${MAX_TEXT_LENGTH} characters`,
    )
  }
  return result
}

function padStartText(
  value: FormulaValue,
  lengthValue: FormulaValue,
  padValue: FormulaValue,
): string {
  const text = toText(value)
  const pad = toText(padValue)
  if (!pad) throw new FormulaRuntimeError('value_error', 'padStart needs a pad string')
  const length = Math.trunc(toNumber(lengthValue))
  if (!Number.isFinite(length) || length < 0 || length > MAX_TEXT_LENGTH) {
    throw new FormulaRuntimeError('value_error', 'padStart length is out of range')
  }
  const current = Array.from(text)
  if (current.length >= length) return text
  const padChars = Array.from(pad)
  const filler: string[] = []
  let index = 0
  while (current.length + filler.length < length) {
    filler.push(padChars[index % padChars.length] as string)
    index += 1
  }
  return filler.join('') + text
}

/**
 * Rejects a pattern that would need backtracking before it ever runs (FN-010):
 * backreferences, lookbehind and a quantifier on an already quantified group are
 * the shapes that turn into ReDoS, and none of them is needed for the replacements
 * a cell does. The same check runs when a formula is saved.
 */
export function assertSafePattern(pattern: string): void {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    throw new FormulaRuntimeError(
      'value_error',
      `A pattern may be at most ${MAX_PATTERN_LENGTH} characters`,
    )
  }
  if (/\\[1-9]/.test(pattern)) {
    throw new FormulaRuntimeError(
      'value_error',
      'regexReplace does not allow backreferences: they need backtracking',
    )
  }
  if (/\(\?<[=!]/.test(pattern)) {
    throw new FormulaRuntimeError(
      'value_error',
      'regexReplace does not allow lookbehind: it needs backtracking',
    )
  }
  if (/\([^()]*[*+][^()]*\)\s*[*+{]/.test(pattern)) {
    throw new FormulaRuntimeError(
      'value_error',
      'regexReplace does not allow a repeated group that already repeats: it needs backtracking',
    )
  }
}

function compilePattern(pattern: string): RegExp {
  try {
    return new RegExp(pattern, 'gu')
  } catch {
    throw new FormulaRuntimeError('value_error', 'That pattern is not a valid regular expression')
  }
}

/** `date(y, m, d)`: a real calendar day, never a rollover (FN-044). */
function dateFromParts(
  yearValue: FormulaValue,
  monthValue: FormulaValue,
  dayValue: FormulaValue,
): FormulaDate {
  const year = Math.trunc(toNumber(yearValue))
  const month = Math.trunc(toNumber(monthValue))
  const day = Math.trunc(toNumber(dayValue))
  if (![year, month, day].every((part) => Number.isFinite(part))) {
    throw new FormulaRuntimeError('value_error', 'date needs whole numbers for year, month and day')
  }
  if (year < 1000 || year > 9999) {
    throw new FormulaRuntimeError('value_error', 'date needs a four digit year')
  }
  if (month < 1 || month > 12) {
    throw new FormulaRuntimeError('value_error', 'date needs a month from 1 to 12')
  }
  if (day < 1 || day > 31) {
    throw new FormulaRuntimeError('value_error', 'date needs a day from 1 to 31')
  }
  const stamp = Date.UTC(year, month - 1, day)
  const built = new Date(stamp)
  if (
    built.getUTCFullYear() !== year ||
    built.getUTCMonth() !== month - 1 ||
    built.getUTCDate() !== day
  ) {
    throw new FormulaRuntimeError(
      'value_error',
      `${year}-${month}-${day} is not a real date`,
    )
  }
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return { kind: 'date', start: iso, hasTime: false }
}

/** Midnight UTC of the calendar day an ISO date falls on, read in the given zone. */
function dayStampOf(iso: string, timeZone: string): number {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return Date.parse(`${iso}T00:00:00Z`)
  const stamp = Date.parse(iso)
  if (!Number.isFinite(stamp)) throw new FormulaRuntimeError('value_error', `${iso} is not a date`)
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(stamp))
  return Date.parse(`${day}T00:00:00Z`)
}

const DAY_MS = 86_400_000

/** Whole calendar days from today to the date, negative when it is past (FN-057). */
function daysUntilDate(value: FormulaValue, options: RuntimeOptions): number {
  const target = dayStampOf(toDate(value).start, options.timeZone)
  const today = dayStampOf(new Date(options.now).toISOString(), options.timeZone)
  return Math.round((target - today) / DAY_MS)
}

const HIJRI_MIN_YEAR = 1300
const HIJRI_MAX_YEAR = 1600

/**
 * Umm al-Qura parts for a date (FN-058), from the ICU calendar table. The spec
 * pins the table to 1300-1600 AH; outside it the answer would be a different
 * calendar, so it is an error instead.
 */
function hijriOf(value: FormulaValue): FormulaValue {
  const stamp = Date.parse(toDate(value).start)
  if (!Number.isFinite(stamp)) {
    throw new FormulaRuntimeError('value_error', 'hijri needs a date')
  }
  const date = new Date(stamp)
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date)
  const read = (type: string) => Number.parseInt(parts.find((part) => part.type === type)?.value ?? '', 10)
  const year = read('year')
  const month = read('month')
  const day = read('day')
  if (![year, month, day].every((part) => Number.isFinite(part))) {
    throw new FormulaRuntimeError('value_error', 'hijri could not read a Hijri date')
  }
  if (year < HIJRI_MIN_YEAR || year > HIJRI_MAX_YEAR) {
    throw new FormulaRuntimeError(
      'value_error',
      `hijri covers ${HIJRI_MIN_YEAR} to ${HIJRI_MAX_YEAR} AH; ${year} is outside the Umm al-Qura table`,
    )
  }
  const monthName = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    timeZone: 'UTC',
    month: 'long',
  }).format(date)
  // The value model has no record type, so the four fields come back as a list
  // in the order the entry names them: year, month, day, monthName.
  return { kind: 'list', items: [year, month, day, monthName] }
}

function relatedOf(options: RuntimeOptions, relation: FormulaValue): FormulaRelatedRow[] {
  const name = toText(relation, options).trim()
  if (!name) throw new FormulaRuntimeError('value_error', 'A relation needs a property name')
  if (!options.relations) return []
  return options.relations(name)
}

function aggregateRelated(
  aggregation: string,
  items: FormulaValue[],
  options: RuntimeOptions,
): FormulaValue {
  const numbers = items.filter(
    (item): item is number => typeof item === 'number' && Number.isFinite(item),
  )
  const present = items.filter((item) => item !== null)
  switch (aggregation) {
    case 'sum':
      return numbers.reduce((total, item) => total + item, 0)
    case 'mean':
      return numbers.length ? numbers.reduce((total, item) => total + item, 0) / numbers.length : 0
    case 'count':
      return present.length
    case 'min':
    case 'max': {
      if (!present.length) return null
      const [first, ...rest] = present
      return rest.reduce((best, item) => {
        const delta = compareValues(item, best as FormulaValue, options)
        return (aggregation === 'min' ? delta < 0 : delta > 0) ? item : best
      }, first as FormulaValue)
    }
    case 'earliest':
    case 'latest': {
      const dates = present.filter(isFormulaDate)
      if (!dates.length) return null
      const [first, ...rest] = dates
      return rest.reduce((best, item) => {
        const delta = Date.parse(item.start) - Date.parse((best as FormulaDate).start)
        return (aggregation === 'earliest' ? delta < 0 : delta > 0) ? item : best
      }, first as FormulaValue)
    }
    case 'unique':
      return new Set(present.map((item) => canonicalKey(item, options))).size
    case 'percentchecked':
      return present.length ? (present.filter((item) => item === true).length / present.length) * 100 : 0
    default:
      throw new FormulaRuntimeError(
        'value_error',
        `rollup does not know the aggregation ${aggregation}`,
      )
  }
}

function rowOf(options: RuntimeOptions): FormulaRow {
  if (!options.row) throw new FormulaRuntimeError('value_error', 'This formula is not running on a row')
  return options.row
}

/** Registry stub for a function the evaluator runs itself because it takes a lambda. */
function lambdaOnly(name: string): FunctionImpl {
  return () => {
    throw new FormulaRuntimeError('type_error', `${name} needs a lambda such as x => x + 1`)
  }
}

const REGISTRY: Record<string, { min: number; max: number; call: FunctionImpl }> = {
  // Text
  concat: {
    min: 0,
    max: Number.POSITIVE_INFINITY,
    call: (args, options) => args.map((arg) => toText(arg, options)).join(''),
  },
  join: {
    min: 1,
    max: 2,
    call: (args, options) => {
      const separator = args.length > 1 ? toText(args[1] ?? null, options) : ', '
      return toList(args[0] ?? null)
        .map((item) => toText(item, options))
        .join(separator)
    },
  },
  length: {
    min: 1,
    max: 1,
    call: (args) => {
      const value = args[0] ?? null
      if (value === null) return 0
      if (typeof value === 'string') return Array.from(value).length
      if (isFormulaList(value)) return value.items.length
      throw new FormulaRuntimeError('type_error', 'length works on text and lists')
    },
  },
  lower: { min: 1, max: 1, call: textFn('lower', (text) => text.toLowerCase()) },
  upper: { min: 1, max: 1, call: textFn('upper', (text) => text.toUpperCase()) },
  trim: { min: 1, max: 1, call: textFn('trim', (text) => text.trim()) },
  contains: {
    min: 2,
    max: 2,
    call: (args, options) => {
      const haystack = args[0] ?? null
      const needle = args[1] ?? null
      if (isFormulaList(haystack)) {
        return haystack.items.some((item) => equalValues(item, needle, options))
      }
      return toText(haystack, options).includes(toText(needle, options))
    },
  },
  replace: {
    min: 3,
    max: 3,
    call: (args, options) => {
      const source = toText(args[0] ?? null, options)
      const search = toText(args[1] ?? null, options)
      const replacement = toText(args[2] ?? null, options)
      if (!search) throw new FormulaRuntimeError('value_error', 'replace needs a search string')
      return source.replace(search, replacement)
    },
  },
  replaceall: {
    min: 3,
    max: 3,
    call: (args, options) => {
      const source = toText(args[0] ?? null, options)
      const search = toText(args[1] ?? null, options)
      const replacement = toText(args[2] ?? null, options)
      if (!search) throw new FormulaRuntimeError('value_error', 'replaceAll needs a search string')
      return source.split(search).join(replacement)
    },
  },
  slice: {
    min: 2,
    max: 3,
    call: (args) => {
      const value = args[0] ?? null
      const text =
        typeof value === 'string' ? Array.from(value) : toList(value).map((item) => String(item))
      const start = Math.trunc(toNumber(args[1] ?? null))
      const end = args.length > 2 ? Math.trunc(toNumber(args[2] ?? null)) : text.length
      const from = start < 0 ? Math.max(0, text.length + start) : Math.min(start, text.length)
      const to = end < 0 ? Math.max(0, text.length + end) : Math.min(end, text.length)
      const out = text.slice(from, Math.max(from, to))
      if (typeof value === 'string') return out.join('')
      return { kind: 'list', items: out } satisfies FormulaList
    },
  },
  split: {
    min: 1,
    max: 2,
    call: (args, options) => {
      const source = toText(args[0] ?? null, options)
      const separator = args.length > 1 ? toText(args[1] ?? null, options) : ' '
      if (!separator) throw new FormulaRuntimeError('value_error', 'split needs a separator')
      return { kind: 'list', items: source.split(separator) } satisfies FormulaList
    },
  },
  format: {
    min: 1,
    max: 2,
    call: (args, options) => formatValue(args[0] ?? null, args[1] ?? null, options),
  },
  tonumber: {
    min: 1,
    max: 1,
    call: (args) => toNumber(args[0] ?? null),
  },
  test: {
    min: 2,
    max: 2,
    call: (args, options) => {
      const source = toText(args[0] ?? null, options)
      const pattern = toText(args[1] ?? null, options)
      if (pattern.length > 200) throw new FormulaRuntimeError('value_error', 'Pattern is too long')
      try {
        return new RegExp(pattern).test(source)
      } catch {
        throw new FormulaRuntimeError('value_error', 'Pattern is not a valid regular expression')
      }
    },
  },

  // Number
  abs: { min: 1, max: 1, call: (args) => Math.abs(toNumber(args[0] ?? null)) },
  ceil: { min: 1, max: 1, call: (args) => Math.ceil(toNumber(args[0] ?? null)) },
  floor: { min: 1, max: 1, call: (args) => Math.floor(toNumber(args[0] ?? null)) },
  round: {
    min: 1,
    max: 2,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      const digits =
        args.length > 1 ? Math.max(0, Math.min(20, Math.trunc(toNumber(args[1] ?? null)))) : 0
      const factor = 10 ** digits
      return Math.round(value * factor) / factor
    },
  },
  sqrt: {
    min: 1,
    max: 1,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      if (value < 0) throw new FormulaRuntimeError('value_error', 'sqrt needs a nonnegative number')
      return Math.sqrt(value)
    },
  },
  pow: {
    min: 2,
    max: 2,
    call: (args) => Math.pow(toNumber(args[0] ?? null), toNumber(args[1] ?? null)),
  },
  roundeven: {
    min: 1,
    max: 2,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      const factor = 10 ** placesOf(args[1] ?? null)
      // Binary artifacts (2.345 * 100 is 234.49999999999997) are removed before the half is judged.
      const scaled = Number((value * factor).toPrecision(15))
      const lower = Math.floor(scaled)
      let rounded: number
      if (scaled - lower === 0.5) rounded = lower % 2 === 0 ? lower : lower + 1
      else rounded = Math.round(scaled)
      return rounded / factor + 0
    },
  },
  trunc: { min: 1, max: 1, call: (args) => Math.trunc(toNumber(args[0] ?? null)) + 0 },
  mod: {
    min: 2,
    max: 2,
    call: (args) => {
      const dividend = toNumber(args[0] ?? null)
      const divisor = toNumber(args[1] ?? null)
      if (divisor === 0) throw new FormulaRuntimeError('value_error', 'mod divides by zero')
      const remainder = dividend % divisor
      // Mathematical modulo: the result takes the sign of the divisor.
      const adjusted =
        remainder !== 0 && remainder < 0 !== divisor < 0 ? remainder + divisor : remainder
      return adjusted + 0
    },
  },
  log: {
    min: 1,
    max: 2,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      if (value <= 0) throw new FormulaRuntimeError('value_error', 'log needs a number above zero')
      if (args.length < 2) return Math.log(value)
      const base = toNumber(args[1] ?? null)
      if (base <= 0 || base === 1)
        throw new FormulaRuntimeError('value_error', 'log base must be above zero and not 1')
      if (base === 10) return Math.log10(value)
      if (base === 2) return Math.log2(value)
      return Number((Math.log(value) / Math.log(base)).toPrecision(15))
    },
  },
  clamp: {
    min: 3,
    max: 3,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      const low = toNumber(args[1] ?? null)
      const high = toNumber(args[2] ?? null)
      if (low > high)
        throw new FormulaRuntimeError(
          'value_error',
          'clamp needs the low end at or below the high end',
        )
      return Math.min(Math.max(value, low), high)
    },
  },
  sign: { min: 1, max: 1, call: (args) => Math.sign(toNumber(args[0] ?? null)) + 0 },
  percent: {
    min: 2,
    max: 2,
    call: (args) => {
      const part = toNumber(args[0] ?? null)
      const whole = toNumber(args[1] ?? null)
      if (whole === 0) return null
      return (part * 100) / whole
    },
  },
  min: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => {
      const values = numbersFrom(args)
      return values.length ? Math.min(...values) : null
    },
  },
  max: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => {
      const values = numbersFrom(args)
      return values.length ? Math.max(...values) : null
    },
  },
  sum: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => numbersFrom(args).reduce((total, value) => total + value, 0),
  },
  mean: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => {
      const values = numbersFrom(args)
      if (!values.length) return null
      return values.reduce((total, value) => total + value, 0) / values.length
    },
  },
  median: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => {
      const values = numbersFrom(args).sort((a, b) => a - b)
      if (!values.length) return null
      const middle = Math.floor(values.length / 2)
      if (values.length % 2) return values[middle] as number
      return ((values[middle - 1] as number) + (values[middle] as number)) / 2
    },
  },

  // Logic (if/ifs/and/or short-circuit in the evaluator)
  empty: {
    min: 1,
    max: 1,
    call: (args) => {
      const value = args[0] ?? null
      if (value === null) return true
      if (typeof value === 'string') return value.trim() === ''
      if (isFormulaList(value)) return value.items.length === 0
      return false
    },
  },
  not: { min: 1, max: 1, call: (args) => !toBoolean(args[0] ?? null) },

  // Dates
  today: {
    min: 0,
    max: 0,
    call: (_args, options) => {
      const parts = zonedParts(options.now, options.timeZone)
      return { kind: 'date', start: dayString(parts.year, parts.month, parts.day), hasTime: false }
    },
  },
  now: {
    min: 0,
    max: 0,
    call: (_args, options) => ({
      kind: 'date',
      start: new Date(options.now).toISOString(),
      hasTime: true,
    }),
  },
  dateadd: {
    min: 3,
    max: 3,
    call: (args) =>
      addToDate(
        toDate(args[0] ?? null),
        Math.trunc(toNumber(args[1] ?? null)),
        unit(args[2] ?? null),
      ),
  },
  datesubtract: {
    min: 3,
    max: 3,
    call: (args) =>
      addToDate(
        toDate(args[0] ?? null),
        -Math.trunc(toNumber(args[1] ?? null)),
        unit(args[2] ?? null),
      ),
  },
  datebetween: {
    min: 3,
    max: 3,
    call: (args) =>
      betweenDates(toDate(args[0] ?? null), toDate(args[1] ?? null), unit(args[2] ?? null)),
  },
  year: {
    min: 1,
    max: 1,
    call: (args, options) => Number(dayStart(toDate(args[0] ?? null), options).slice(0, 4)),
  },
  month: {
    min: 1,
    max: 1,
    call: (args, options) => Number(dayStart(toDate(args[0] ?? null), options).slice(5, 7)),
  },
  day: {
    min: 1,
    max: 1,
    call: (args, options) => Number(dayStart(toDate(args[0] ?? null), options).slice(8, 10)),
  },
  weekday: { min: 1, max: 1, call: (args, options) => weekdayOf(toDate(args[0] ?? null), options) },
  formatdate: {
    min: 2,
    max: 2,
    call: (args, options) => {
      const pattern = toText(args[1] ?? null, options)
      if (!pattern) throw new FormulaRuntimeError('value_error', 'formatDate needs a pattern')
      return formatDateValue(toDate(args[0] ?? null), pattern, options)
    },
  },
  parsedate: {
    min: 1,
    max: 1,
    call: (args, options) => parseDateValue(toText(args[0] ?? null, options)),
  },
  startof: {
    min: 2,
    max: 2,
    call: (args, options) => startOfDate(toDate(args[0] ?? null), unit(args[1] ?? null), options),
  },
  endof: {
    min: 2,
    max: 2,
    call: (args, options) => endOfDate(toDate(args[0] ?? null), unit(args[1] ?? null), options),
  },

  // Lists
  first: {
    min: 1,
    max: 1,
    call: (args) => toList(args[0] ?? null)[0] ?? null,
  },
  last: {
    min: 1,
    max: 1,
    call: (args) => {
      const items = toList(args[0] ?? null)
      return items.length ? (items[items.length - 1] as FormulaValue) : null
    },
  },
  at: {
    min: 2,
    max: 2,
    call: (args) => {
      const items = toList(args[0] ?? null)
      const index = Math.trunc(toNumber(args[1] ?? null))
      if (index < 0 || index >= items.length) {
        throw new FormulaRuntimeError('value_error', 'List index is out of range')
      }
      return items[index] as FormulaValue
    },
  },
  unique: {
    min: 1,
    max: 1,
    call: (args, options) => {
      const seen = new Set<string>()
      const out: FormulaValue[] = []
      for (const item of toList(args[0] ?? null)) {
        const key = canonicalKey(item, options)
        if (seen.has(key)) continue
        seen.add(key)
        out.push(item)
      }
      return { kind: 'list', items: out } satisfies FormulaList
    },
  },
  sort: {
    min: 1,
    max: 2,
    call: (args, options) => {
      const direction = args.length > 1 ? toText(args[1] ?? null, options).toLowerCase() : 'asc'
      if (direction !== 'asc' && direction !== 'desc') {
        throw new FormulaRuntimeError('value_error', 'sort direction is asc or desc')
      }
      const items = [...toList(args[0] ?? null)]
      items.sort((a, b) => compareValues(a, b, options))
      if (direction === 'desc') items.reverse()
      return { kind: 'list', items } satisfies FormulaList
    },
  },
  flat: {
    min: 1,
    max: 1,
    call: (args) => {
      const out: FormulaValue[] = []
      for (const item of toList(args[0] ?? null)) {
        if (isFormulaList(item)) out.push(...item.items)
        else out.push(item)
      }
      return { kind: 'list', items: out } satisfies FormulaList
    },
  },
  // Text: Unicode, Arabic and safety caps (FN-004, FN-010, FN-013, FN-014, FN-017, FN-018, FN-020, FN-022)
  graphemes: { min: 1, max: 1, call: (args) => graphemesOf(toText(args[0] ?? null)) },
  regexreplace: {
    min: 3,
    max: 3,
    call: (args) => {
      const pattern = toText(args[1] ?? null)
      assertSafePattern(pattern)
      const replacement = toText(args[2] ?? null)
      return toText(args[0] ?? null).replace(compilePattern(pattern), replacement)
    },
  },
  startswith: {
    min: 2,
    max: 2,
    call: (args) => toText(args[0] ?? null).startsWith(toText(args[1] ?? null)),
  },
  endswith: {
    min: 2,
    max: 2,
    call: (args) => toText(args[0] ?? null).endsWith(toText(args[1] ?? null)),
  },
  repeat: { min: 2, max: 2, call: (args) => repeatText(args[0] ?? null, args[1] ?? null) },
  padstart: {
    min: 3,
    max: 3,
    call: (args) => padStartText(args[0] ?? null, args[1] ?? null, args[2] ?? null),
  },
  normalizear: { min: 1, max: 1, call: textFn('normalizeAr', normalizeArabic) },
  slug: { min: 1, max: 1, call: textFn('slug', slugify) },

  // Number: a draw that only a refresh changes (FN-041)
  random: { min: 0, max: 0, call: () => Math.random() },

  // Dates: built days, epoch milliseconds, countdowns, Hijri (FN-044, FN-056, FN-057, FN-058)
  date: {
    min: 3,
    max: 3,
    call: (args) => dateFromParts(args[0] ?? null, args[1] ?? null, args[2] ?? null),
  },
  timestamp: {
    min: 1,
    max: 1,
    call: (args) => {
      const stamp = Date.parse(toDate(args[0] ?? null).start)
      if (!Number.isFinite(stamp)) throw new FormulaRuntimeError('value_error', 'timestamp needs a date')
      return stamp
    },
  },
  daysuntil: {
    min: 1,
    max: 1,
    call: (args, options) => daysUntilDate(args[0] ?? null, options),
  },
  hijri: { min: 1, max: 1, call: (args) => hijriOf(args[0] ?? null) },

  // Logic: first value that is not empty (FN-065)
  coalesce: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) => {
      for (const arg of args) {
        if (arg === null) continue
        if (typeof arg === 'string' && arg.trim() === '') continue
        if (isFormulaList(arg) && arg.items.length === 0) continue
        return arg
      }
      return null
    },
  },

  // Lists: counts and the lambda functions the evaluator runs (FN-077 to FN-079)
  count: { min: 1, max: 1, call: (args) => toList(args[0] ?? null).length },
  map: { min: 2, max: 2, call: lambdaOnly('map') },
  filter: { min: 2, max: 2, call: lambdaOnly('filter') },
  find: { min: 2, max: 2, call: lambdaOnly('find') },
  some: { min: 2, max: 2, call: lambdaOnly('some') },
  every: { min: 2, max: 2, call: lambdaOnly('every') },
  countif: { min: 2, max: 2, call: lambdaOnly('countIf') },
  reduce: { min: 3, max: 3, call: lambdaOnly('reduce') },

  // Row and database reads (FN-081 to FN-090)
  id: {
    min: 0,
    max: 0,
    call: (_args, options) => {
      const id = rowOf(options).id
      if (typeof id !== 'string' || !id) {
        throw new FormulaRuntimeError('value_error', 'id() needs a stored row')
      }
      return id
    },
  },
  created: {
    min: 0,
    max: 0,
    call: (_args, options) => ({
      kind: 'date',
      start: new Date(rowOf(options).createdAt).toISOString(),
      hasTime: true,
    }),
  },
  edited: {
    min: 0,
    max: 0,
    call: (_args, options) => ({
      kind: 'date',
      start: new Date(rowOf(options).updatedAt).toISOString(),
      hasTime: true,
    }),
  },
  rel: {
    min: 1,
    max: 1,
    call: (args, options) => ({
      kind: 'list',
      items: relatedOf(options, args[0] ?? null).map((row) => row.id),
    }),
  },
  lookup: {
    min: 2,
    max: 2,
    call: (args, options) => {
      const property = toText(args[1] ?? null, options).trim()
      if (!property) throw new FormulaRuntimeError('value_error', 'lookup needs a property name')
      return {
        kind: 'list',
        items: relatedOf(options, args[0] ?? null).map((row) => row.value(property)),
      }
    },
  },
  rollup: {
    min: 3,
    max: 3,
    call: (args, options) => {
      const property = toText(args[1] ?? null, options).trim()
      if (!property) throw new FormulaRuntimeError('value_error', 'rollup needs a property name')
      const aggregation = toText(args[2] ?? null, options).trim().toLowerCase()
      const items = relatedOf(options, args[0] ?? null).map((row) => row.value(property))
      return aggregateRelated(aggregation, items, options)
    },
  },
  link: {
    min: 1,
    max: 1,
    call: (args, options) => {
      const page = toText(args[0] ?? null, options).trim()
      if (!page) throw new FormulaRuntimeError('value_error', 'link needs a page')
      return page
    },
  },
  url: {
    min: 1,
    max: 1,
    call: (args, options) => {
      const text = toText(args[0] ?? null, options).trim()
      let parsed: URL
      try {
        parsed = new URL(text)
      } catch {
        throw new FormulaRuntimeError('value_error', `${JSON.stringify(text)} is not a URL`)
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'mailto:') {
        throw new FormulaRuntimeError('value_error', 'A URL starts with http, https or mailto')
      }
      return text
    },
  },
  style: {
    min: 1,
    max: 3,
    call: (args, options) => {
      const text = toText(args[0] ?? null, options)
      if (args.length > 1 && args[1] !== null) {
        const color = toText(args[1], options).trim().toLowerCase()
        if (!THEME_COLORS.has(color)) {
          throw new FormulaRuntimeError(
            'value_error',
            `style does not accept the colour ${JSON.stringify(color)}; use a theme token`,
          )
        }
      }
      if (args.length > 2 && args[2] !== null) {
        const weight = toText(args[2], options).trim().toLowerCase()
        if (!THEME_WEIGHTS.has(weight)) {
          throw new FormulaRuntimeError(
            'value_error',
            `style does not accept the weight ${JSON.stringify(weight)}; use normal, medium, semibold or bold`,
          )
        }
      }
      return text
    },
  },
  bar: {
    min: 2,
    max: 2,
    call: (args) => {
      const value = toNumber(args[0] ?? null)
      const max = toNumber(args[1] ?? null)
      if (!Number.isFinite(value) || !Number.isFinite(max)) {
        throw new FormulaRuntimeError('value_error', 'bar needs two numbers')
      }
      if (max <= 0) return ''
      const ratio = Math.min(1, Math.max(0, value / max))
      const filled = Math.round(ratio * BAR_CELLS)
      return '\u2588'.repeat(filled) + '\u2591'.repeat(BAR_CELLS - filled)
    },
  },
}

/** Canonical comparison key so unique() and equality agree on lists and dates. */
export function canonicalKey(value: FormulaValue, options?: RuntimeOptions): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return `s:${value}`
  if (typeof value === 'number') return `n:${value}`
  if (typeof value === 'boolean') return `b:${value}`
  if (isFormulaDate(value)) return `d:${value.start}`
  return `l:${value.items.map((item) => canonicalKey(item, options)).join('|')}`
}

export function equalValues(a: FormulaValue, b: FormulaValue, options?: RuntimeOptions): boolean {
  if (a === null || b === null) return a === b
  if (typeof a === 'number' && typeof b === 'number') return a === b
  if (isFormulaDate(a) && isFormulaDate(b)) return Date.parse(a.start) === Date.parse(b.start)
  if (isFormulaList(a) && isFormulaList(b)) {
    return (
      a.items.length === b.items.length &&
      a.items.every((item, index) => equalValues(item, b.items[index] ?? null, options))
    )
  }
  if (typeof a === 'object' || typeof b === 'object')
    return canonicalKey(a, options) === canonicalKey(b, options)
  return a === b
}

export function compareValues(a: FormulaValue, b: FormulaValue, options: RuntimeOptions): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (isFormulaDate(a) && isFormulaDate(b)) return Date.parse(a.start) - Date.parse(b.start)
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return toText(a, options).localeCompare(toText(b, options), options.locale)
}

/** Display name for a registry key, so `dateadd` shows as `dateAdd` in the editor. */
export const CANONICAL_NAMES: Record<string, string> = {
  regexreplace: 'regexReplace',
  startswith: 'startsWith',
  endswith: 'endsWith',
  padstart: 'padStart',
  normalizear: 'normalizeAr',
  daysuntil: 'daysUntil',
  countif: 'countIf',
  replaceall: 'replaceAll',
  roundeven: 'roundEven',
  tonumber: 'toNumber',
  dateadd: 'dateAdd',
  datesubtract: 'dateSubtract',
  datebetween: 'dateBetween',
  formatdate: 'formatDate',
  parsedate: 'parseDate',
  startof: 'startOf',
  endof: 'endOf',
}

export function canonicalName(name: string): string {
  const key = name.toLowerCase()
  return CANONICAL_NAMES[key] ?? key
}

export function callFunction(
  name: string,
  args: FormulaValue[],
  options: RuntimeOptions,
): FormulaValue {
  const entry = REGISTRY[name.toLowerCase()]
  if (!entry) throw new FormulaRuntimeError('name_error', `Unknown function ${name}`)
  if (args.length < entry.min || args.length > entry.max) {
    const range =
      entry.max === Number.POSITIVE_INFINITY
        ? `${entry.min} or more`
        : `${entry.min} to ${entry.max}`
    throw new FormulaRuntimeError('value_error', `${canonicalName(name)} takes ${range} arguments`)
  }
  return entry.call(args, options)
}

export function hasFunction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(REGISTRY, name.toLowerCase())
}

/** Names for the editor's function catalogue (DBS-065.2), sorted for stable output. */
export function functionNames(): string[] {
  return Object.keys(REGISTRY).map(canonicalName).sort()
}
