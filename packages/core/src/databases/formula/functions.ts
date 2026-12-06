/**
 * Function library and value coercion for the formula language (DBS-061).
 *
 * Every function is pure: dates read the injected clock, time zone and week start
 * from `RuntimeOptions`, so results are reproducible in tests and identical on
 * server and device. Nothing here touches storage, the network or the DOM, which
 * is what makes untrusted formulas safe to evaluate (DBS-062).
 */
import { normalizeArabic } from '../../i18n/arabic-text'
import { slugFor } from '../../knowledge/anchors'
import {
  FormulaRuntimeError,
  isFormulaDate,
  isFormulaList,
  type FormulaDate,
  type FormulaList,
  type FormulaValue,
  type FormulaRelationResolver,
  type FormulaRelatedRow,
} from './types'

export interface RuntimeOptions {
  now: number
  timeZone: string
  weekStart: 'monday' | 'sunday' | 'saturday'
  locale: string
  /** Row timestamps, so `created()` and `edited()` stay pure (FN-082, FN-083). */
  row?: { createdAt?: number; updatedAt?: number }
  /**
   * The row being evaluated, for `id()`. Required, because a formula that names its own row needs a
   * row to name: a caller with none passes the id it is evaluating for, rather than a default that
   * would make `id()` answer with a row nobody asked about.
   */
  relations?: FormulaRelationResolver
  rowId: string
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

/** A row timestamp as a date-time value, for `created()` and `edited()` (FN-082, FN-083). */
function rowDate(stamp: number | undefined, name: string): FormulaDate {
  if (typeof stamp !== 'number' || !Number.isFinite(stamp))
    throw new FormulaRuntimeError('value_error', `${name}() needs a row timestamp`)
  return { kind: 'date', start: new Date(stamp).toISOString(), hasTime: true }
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

/** Extended grapheme clusters (FN-004): what a reader calls one character, marks included. */
function graphemeCount(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    let count = 0
    for (const _ of segmenter.segment(text)) count += 1
    return count
  }
  // Every engine this ships on has Segmenter; code points are the honest fallback, not graphemes.
  return Array.from(text).length
}

/** The longest pattern a formula may carry (FN-010). Length is the cheap ReDoS guard. */
const MAX_PATTERN_LENGTH = 500
/** The longest text `repeat` will build (FN-017), so one formula cannot fill memory. */
const MAX_REPEAT_CHARS = 100_000
const MAX_REPEAT_TIMES = 1000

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

function regexReplace(text: string, pattern: string, replacement: string): string {
  assertSafePattern(pattern)
  if (pattern.length > MAX_PATTERN_LENGTH) {
    throw new FormulaRuntimeError(
      'value_error',
      `A pattern may be at most ${MAX_PATTERN_LENGTH} characters`,
    )
  }
  let compiled: RegExp
  try {
    compiled = new RegExp(pattern, 'gu')
  } catch {
    throw new FormulaRuntimeError('value_error', `Not a usable pattern: ${pattern}`)
  }
  return text.replace(compiled, replacement)
}

function repeatText(text: string, times: number): string {
  const n = Math.trunc(times)
  if (n < 0) throw new FormulaRuntimeError('value_error', 'repeat takes a count of 0 or more')
  if (n > MAX_REPEAT_TIMES) {
    throw new FormulaRuntimeError('value_error', `repeat is capped at ${MAX_REPEAT_TIMES} times`)
  }
  const out = text.repeat(n)
  if (out.length > MAX_REPEAT_CHARS) {
    throw new FormulaRuntimeError(
      'value_error',
      `repeat is capped at ${MAX_REPEAT_CHARS} characters`,
    )
  }
  return out
}

function padStartText(text: string, length: number, pad: string): string {
  if (pad === '') throw new FormulaRuntimeError('value_error', 'padStart needs a pad character')
  const width = Math.max(0, Math.trunc(length))
  if (width > MAX_REPEAT_CHARS) {
    throw new FormulaRuntimeError('value_error', `padStart is capped at ${MAX_REPEAT_CHARS}`)
  }
  return text.padStart(width, pad)
}

/** Whole calendar days from today to a date, negative when the date has passed (FN-057). */
function daysUntil(target: FormulaDate, options: RuntimeOptions): number {
  const today = dayStart(
    { kind: 'date', start: new Date(options.now).toISOString(), hasTime: true },
    options,
  )
  const day = dayStart(target, options)
  const from = Date.parse(`${today}T00:00:00Z`)
  const to = Date.parse(`${day}T00:00:00Z`)
  return Math.round((to - from) / 86_400_000)
}

function textFn(name: string, run: (text: string) => string): FunctionImpl {
  return (args) => {
    if (args.length !== 1) throw new FormulaRuntimeError('value_error', `${name} takes one value`)
    return run(toText(args[0] ?? null))
  }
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
  const read = (type: string) =>
    Number.parseInt(parts.find((part) => part.type === type)?.value ?? '', 10)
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
      return present.length
        ? (present.filter((item) => item === true).length / present.length) * 100
        : 0
    default:
      throw new FormulaRuntimeError(
        'value_error',
        `rollup does not know the aggregation ${aggregation}`,
      )
  }
}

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
const BAR_CELLS = 10

/** Registry stub for a function the evaluator runs itself because it takes a lambda. */
function lambdaOnly(name: string): FunctionImpl {
  return () => {
    throw new FormulaRuntimeError('type_error', `${name} needs a lambda such as x => x + 1`)
  }
}

const REGISTRY: Record<string, { min: number; max: number; call: FunctionImpl }> = {
  every: { min: 2, max: 2, call: lambdaOnly('every') },

  some: { min: 2, max: 2, call: lambdaOnly('some') },

  find: { min: 2, max: 2, call: lambdaOnly('find') },

  filter: { min: 2, max: 2, call: lambdaOnly('filter') },

  map: { min: 2, max: 2, call: lambdaOnly('map') },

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
      if (
        parsed.protocol !== 'http:' &&
        parsed.protocol !== 'https:' &&
        parsed.protocol !== 'mailto:'
      ) {
        throw new FormulaRuntimeError('value_error', 'A URL starts with http, https or mailto')
      }
      return text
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

  rollup: {
    min: 3,
    max: 3,
    call: (args, options) => {
      const property = toText(args[1] ?? null, options).trim()
      if (!property) throw new FormulaRuntimeError('value_error', 'rollup needs a property name')
      const aggregation = toText(args[2] ?? null, options)
        .trim()
        .toLowerCase()
      const items = relatedOf(options, args[0] ?? null).map((row) => row.value(property))
      return aggregateRelated(aggregation, items, options)
    },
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

  rel: {
    min: 1,
    max: 1,
    call: (args, options) => ({
      kind: 'list',
      items: relatedOf(options, args[0] ?? null).map((row) => row.id),
    }),
  },

  hijri: { min: 1, max: 1, call: (args) => hijriOf(args[0] ?? null) },

  // Logic: first value that is not empty (FN-065)

  /**
   * `reduce` is dispatched by the evaluator, which is the only place that can run a lambda body with
   * its names bound. This entry makes the name known and pins its arity, so `hasFunction('reduce')`
   * is true and a wrong count is the registry's error rather than a name error. Reached only if
   * something calls it with already-evaluated arguments, which cannot carry a lambda.
   */
  reduce: {
    min: 2,
    max: 3,
    call: () => {
      throw new FormulaRuntimeError(
        'value_error',
        'reduce needs a list, a lambda and an optional start value',
      )
    },
  },
  /** The id of the row this formula is computed for. */
  id: { min: 0, max: 0, call: (_args, options) => options.rowId },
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
  // ── The rest of the text reference (FN-004, 010, 013, 014, 017, 018, 020, 022) ─────────────
  graphemes: {
    min: 1,
    max: 1,
    call: (args) => graphemeCount(toText(args[0] ?? null)),
  },
  regexreplace: {
    min: 3,
    max: 3,
    call: (args) =>
      regexReplace(toText(args[0] ?? null), toText(args[1] ?? null), toText(args[2] ?? null)),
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
  repeat: {
    min: 2,
    max: 2,
    call: (args) => repeatText(toText(args[0] ?? null), toNumber(args[1] ?? null)),
  },
  padstart: {
    min: 3,
    max: 3,
    call: (args) =>
      padStartText(toText(args[0] ?? null), toNumber(args[1] ?? null), toText(args[2] ?? null)),
  },
  /** Arabic search folding (FN-020). Ta marbuta folds to ha here because the spec says so. */
  normalizear: {
    min: 1,
    max: 1,
    call: (args) => normalizeArabic(toText(args[0] ?? null), { foldTaMarbuta: true }),
  },
  /** The same slug heading anchors use (FN-022), so a formula cannot invent a second one. */
  slug: {
    min: 1,
    max: 1,
    call: (args) => slugFor(toText(args[0] ?? null)),
  },

  // ── Logic (FN-065) ─────────────────────────────────────────────────────────────────────────
  // `if`, `ifs`, `and` and `or` live in the evaluator, which must short-circuit and can only do
  // that before the arguments are evaluated. They are not registry entries.
  /** First non-empty argument, where empty is null or blank text (FN-065). */
  coalesce: {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    call: (args) =>
      args.find(
        (value) =>
          value !== null &&
          !(typeof value === 'string' && value.trim() === '') &&
          !(isFormulaList(value) && value.items.length === 0),
      ) ?? null,
  },

  // ── Number (FN-041) ────────────────────────────────────────────────────────────────────────
  /** [0,1). The "only on request" rule is storage's: the cell keeps the value until refreshed. */
  random: {
    min: 0,
    max: 0,
    call: () => Math.random(),
  },

  // ── Dates (FN-056, 057) ────────────────────────────────────────────────────────────────────
  timestamp: {
    min: 1,
    max: 1,
    call: (args) => Date.parse(toDate(args[0] ?? null).start),
  },
  daysuntil: {
    min: 1,
    max: 1,
    call: (args, options) => daysUntil(toDate(args[0] ?? null), options),
  },

  // Builds a date from parts; an impossible day is an error, never rolled over (FN-044).
  date: {
    min: 3,
    max: 3,
    call: (args) => {
      const year = Math.trunc(toNumber(args[0] ?? null))
      const month = Math.trunc(toNumber(args[1] ?? null))
      const day = Math.trunc(toNumber(args[2] ?? null))
      const iso = `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`
      const stamp = Date.parse(`${iso}T00:00:00Z`)
      if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== iso) {
        throw new FormulaRuntimeError('value_error', `${iso} is not a real date`)
      }
      return { kind: 'date', start: iso, hasTime: false } satisfies FormulaDate
    },
  },

  /** Number of items in a list (FN-077). A scalar counts as one item; null counts as zero. */
  count: {
    min: 1,
    max: 1,
    call: (args) => toList(args[0] ?? null).length,
  },

  // Row timestamps (FN-082, FN-083). Pure: the clock comes from the context row, not `Date.now()`.
  created: {
    min: 0,
    max: 0,
    call: (_args, options) => rowDate(options.row?.createdAt, 'created'),
  },
  edited: {
    min: 0,
    max: 0,
    call: (_args, options) => rowDate(options.row?.updatedAt, 'edited'),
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
  replaceall: 'replaceAll',
  roundeven: 'roundEven',
  tonumber: 'toNumber',
  dateadd: 'dateAdd',
  datesubtract: 'dateSubtract',
  countif: 'countIf',
  datebetween: 'dateBetween',
  formatdate: 'formatDate',
  parsedate: 'parseDate',
  startof: 'startOf',
  endof: 'endOf',
  regexreplace: 'regexReplace',
  startswith: 'startsWith',
  endswith: 'endsWith',
  padstart: 'padStart',
  normalizear: 'normalizeAr',
  daysuntil: 'daysUntil',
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
