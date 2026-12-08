/**
 * Filter operator registry (DBS-031, DBS-100 to DBS-125).
 *
 * One registration object per operator, the same shape the block registry uses: an id, the
 * property types it serves, the operand it expects, and a pure `match` function. Saved views
 * store operator ids, so an id here is a storage contract and is never renamed; the legacy
 * short ids (`eq`, `contains`, `empty`, ...) stay accepted and are canonicalized on read.
 *
 * Shared semantics live here once so per-type entries cannot drift:
 * - empty versus missing (DBS-124): a missing cell, an empty string, a whitespace-only string,
 *   an empty list and a junk value all count as empty, and only the emptiness operators
 *   classify them. The one exception is checkbox, where missing counts as unchecked.
 * - locale matching (DBS-125): NFC plus trim plus case folding by default, with per-clause
 *   `caseSensitive` and `arabicLoose` options. Loose mode folds Arabic diacritics, tatweel,
 *   alef forms, alef maksura and Arabic-Indic digits, and folds taa marbuta only for suffixes.
 * - dates compare at day granularity in the view's time zone (DBS-113); relative windows are
 *   computed from the injected clock so tests are reproducible (DBS-114).
 *
 * Nothing here reads storage, the network or the DOM.
 */
import {
  DatabaseError,
  type CellValue,
  type DateValue,
  type DatabaseProperty,
  type DateRangeMode,
  type FilterCondition,
  type FilterOperator,
  type PropertyType,
} from './types'
import { contactMatches, type ContactKind } from './filter-contact'

/** Everything an operator may read. The clock, zone and week start are injected (DBS-061 style). */
export interface FilterContext {
  /** Milliseconds since the epoch. */
  now: number
  /** IANA zone used for day granularity and relative windows. */
  timeZone: string
  /** First day of the week for `date.this_week`. */
  weekStart: 'monday' | 'sunday' | 'saturday'
  /** Locale for text comparison and sorting. */
  locale: string
  /** Viewer id, so a saved `me` operand resolves per viewer (DBS-118). */
  personId?: string | null
  /** Already-computed values for formula and rollup properties, keyed `rowId:propertyId`. */
  computed?: (rowId: string, propertyId: string) => CellValue | undefined
  /** True when the computed cell for `rowId:propertyId` is an error value (DBS-122). */
  computedError?: (rowId: string, propertyId: string) => boolean
}

export function defaultFilterContext(now = Date.now()): FilterContext {
  return { now, timeZone: 'UTC', weekStart: 'monday', locale: 'en' }
}

/** Operand shape an operator needs from the editor and the validator. */
export type OperandKind =
  | 'none'
  | 'text'
  | 'number'
  | 'option'
  | 'options'
  | 'boolean'
  | 'day'
  | 'day_range'
  | 'window'
  | 'row'
  | 'range'

export interface FilterOperatorSpec {
  id: FilterOperator
  types: readonly PropertyType[]
  operand: OperandKind
  /** `empty` operators classify emptiness; `positive` and `negative` never match an empty cell. */
  kind: 'positive' | 'negative' | 'empty'
  match(
    property: DatabaseProperty,
    value: CellValue,
    clause: FilterCondition,
    ctx: FilterContext,
  ): boolean
}

const TEXT_TYPES = ['title', 'text', 'unique_id', 'url', 'email'] as const
const NUMBER_TYPES = ['number', 'rollup', 'auto_number'] as const
const DATE_TYPES = ['date', 'created_time', 'edited_time'] as const

/** Arabic letters that differ only by hamza or by a final form fold to one letter (DBS-125 rule 2). */
const ALEF_FORMS = /[\u0622\u0623\u0625\u0671]/g
const ARABIC_DIACRITICS = /[\u064B-\u0652\u0653-\u0655\u0670]/g
const TATWEEL = /\u0640/g
const ALEF_MAKSURA = /\u0649/g
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g
const PERSIAN_DIGITS = /[\u06F0-\u06F9]/g

/**
 * Arabic search normalization (FN-020, DBS-125): unify alef forms, alef maksura and Persian
 * digits, strip diacritics and tatweel, and map Arabic-Indic digits to ASCII. Idempotent.
 * Taa marbuta is left alone; only `normalizeText` folds it, and only for suffix matching.
 */
export function normalizeAr(text: string): string {
  return text
    .replace(ARABIC_DIACRITICS, '')
    .replace(TATWEEL, '')
    .replace(ALEF_FORMS, '\u0627')
    .replace(ALEF_MAKSURA, '\u064A')
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0))
}

export interface TextMatchOptions {
  caseSensitive?: boolean
  /** Fold Arabic variants so diacritics and alef forms do not defeat a search (DBS-125). */
  arabicLoose?: boolean
  /** Fold a final taa marbuta to haa; used by `ends_with` only (DBS-125 rule 2). */
  foldTaa?: boolean
}

/** Normalizes one side of a text comparison. Comparison is NFC, trimmed, then folded. */
export function normalizeText(text: string, options: TextMatchOptions = {}): string {
  let out = text.normalize('NFC').trim()
  if (options.arabicLoose) {
    out = normalizeAr(out)
    if (options.foldTaa) out = out.replace(/\u0629/g, '\u0647')
  }
  return options.caseSensitive ? out : out.toLowerCase()
}

/** A stored value as comparable text, or null when the cell is empty. */
function textOf(value: CellValue | undefined): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.join(', ')
  return (value as DateValue).start
}

/**
 * Empty versus missing (DBS-124): missing, `''`, whitespace-only text, an empty list and a junk
 * value all count as empty. A tatweel-only string is not empty because tatweel is visible.
 * A zero-width-only string counts as empty (DBS-103 rule 2).
 */
export function isEmptyValue(property: DatabaseProperty, value: CellValue): boolean {
  // A checkbox has no empty state (DBS-124 rule 1): unchecked is a value, so a cell that was
  // never written still answers `is unchecked`.
  if (property.type === 'checkbox') return false
  if (value === null || value === undefined) return true
  switch (property.type) {
    case 'title':
    case 'text':
    case 'url':
    case 'email':
      return typeof value === 'string' ? isBlankText(value) : true
    case 'number':
    case 'rollup':
      return typeof value === 'number' && Number.isFinite(value) ? false : true
    case 'select':
      return typeof value === 'string' ? !value : true
    case 'multi_select':
    case 'relation':
      return Array.isArray(value) ? value.length === 0 : true
    case 'date':
      return isDateValue(value) ? !value.start : true
    case 'created_time':
    case 'edited_time':
      return !(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
    case 'formula':
      return value === null || value === undefined
    default:
      return value === null || value === undefined
  }
}

function isBlankText(text: string): boolean {
  // Zero-width space, joiner and non-joiner carry no visible glyph on their own.
  const withoutZeroWidth = text.replace(/[\u200B-\u200D\uFEFF]/g, '')
  return withoutZeroWidth.trim().length === 0
}

function isDateValue(value: CellValue): value is DateValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && 'start' in value
}

/** A value the property type cannot represent: import junk, never a filter error (DBS-124 rule 4). */
export function isJunkValue(property: DatabaseProperty, value: CellValue): boolean {
  if (value === null || value === undefined) return false
  switch (property.type) {
    case 'number':
    case 'rollup':
      return !(typeof value === 'number' && Number.isFinite(value))
    case 'date':
      return !isDateValue(value)
    case 'select':
      return typeof value !== 'string'
    case 'multi_select':
    case 'relation':
      return !Array.isArray(value)
    case 'checkbox':
      return typeof value !== 'boolean'
    default:
      return false
  }
}

/** `YYYY-MM-DD` of the instant's day in the given zone (DBS-113 rule 1). */
export function localDay(iso: string, timeZone: string): string | null {
  const stamp = Date.parse(iso)
  if (!Number.isFinite(stamp)) return null
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(new Date(stamp))
  return /^\d{4}-\d{2}-\d{2}$/.test(parts) ? parts : null
}

/** Today's calendar day in the given zone. */
export function todayIn(timeZone: string, now: number): string {
  return localDay(new Date(now).toISOString(), timeZone) ?? new Date(now).toISOString().slice(0, 10)
}

function dayOf(value: CellValue, timeZone: string): string | null {
  if (typeof value === 'number') return localDay(new Date(value).toISOString(), timeZone)
  if (!isDateValue(value)) return null
  return value.hasTime ? localDay(value.start, timeZone) : value.start.slice(0, 10)
}

function shiftDay(day: string, days: number): string {
  const stamp = Date.parse(`${day}T00:00:00Z`)
  if (!Number.isFinite(stamp)) return day
  return new Date(stamp + days * 86_400_000).toISOString().slice(0, 10)
}

function startOfWeek(day: string, weekStart: FilterContext['weekStart']): string {
  const stamp = Date.parse(`${day}T00:00:00Z`)
  const weekday = new Date(stamp).getUTCDay()
  const first = weekStart === 'monday' ? 1 : weekStart === 'saturday' ? 6 : 0
  return shiftDay(day, -((weekday - first + 7) % 7))
}

function endOfMonth(day: string): string {
  const [year, month] = day.split('-').map(Number)
  const last = new Date(Date.UTC(year!, month!, 0)).getUTCDate()
  return `${day.slice(0, 8)}${String(last).padStart(2, '0')}`
}

function numberOperand(clause: FilterCondition): number {
  const value = clause.value
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new DatabaseError('invalid_filter', 'This filter needs a number')
  return value
}

function textOperand(clause: FilterCondition): string {
  const value = clause.value
  if (typeof value !== 'string' || value.trim() === '')
    throw new DatabaseError('invalid_filter', 'This filter needs a value')
  return value
}

function optionOperand(clause: FilterCondition): string {
  const value = clause.value
  if (typeof value !== 'string' || !value)
    throw new DatabaseError('invalid_filter', 'Choose an option')
  return value
}

function optionSetOperand(clause: FilterCondition): string[] {
  const value = clause.value
  if (!Array.isArray(value) || value.length === 0)
    throw new DatabaseError('invalid_filter', 'Choose at least one option')
  return [...new Set(value)]
}

function rowOperand(clause: FilterCondition): string {
  const value = clause.value
  if (typeof value !== 'string' || !value)
    throw new DatabaseError('invalid_filter', 'Choose a related row')
  return value
}

function dayOperand(clause: FilterCondition): string {
  const value = clause.value
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new DatabaseError('invalid_filter', 'Choose a calendar day')
  return value
}

function windowDays(clause: FilterCondition): number {
  const days = clause.days
  if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 3650)
    throw new DatabaseError('invalid_filter', 'A day window must be from 1 to 3650 days')
  return days
}

/**
 * The operand window of `date.overlaps` (DBS-115): `value` is its first day and the optional
 * `value2` its last, so a single day is a one-day window and needs no second field.
 */
function dayWindow(clause: FilterCondition): [string, string] {
  const from = dayOperand(clause)
  if (clause.value2 === undefined) return [from, from]
  const to = clause.value2
  if (typeof to !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(to))
    throw new DatabaseError('invalid_filter', 'Choose a calendar day')
  if (to < from) throw new DatabaseError('invalid_filter', 'The range ends before it starts')
  return [from, to]
}

/**
 * How a row's own range relates to the operand window (DBS-115 rule 1). Omitted reads as
 * `overlaps`, so every clause written before the modes existed keeps matching as it did; an unknown
 * mode is a filter error rather than a clause that silently matches nothing.
 */
function dateRangeMode(clause: FilterCondition): DateRangeMode {
  const mode = clause.mode
  if (mode === undefined) return 'overlaps'
  const known: readonly DateRangeMode[] = ['overlaps', 'starts_within', 'ends_within', 'contains']
  if (!known.includes(mode))
    throw new DatabaseError('invalid_filter', 'Choose how the range relates to the window')
  return mode
}

/**
 * A row's own day range for overlap (DBS-115 rules 2 and 3): a value with an end is a range, a
 * value with a start only is that single day, and a range whose end is before its start is a data
 * issue that matches nothing rather than a filter error.
 */
function rowDayRange(value: CellValue, timeZone: string): [string, string] | null {
  const from = dayOf(value, timeZone)
  if (from === null) return null
  if (!isDateValue(value) || !value.end) return [from, from]
  const to = value.hasTime ? localDay(value.end, timeZone) : value.end.slice(0, 10)
  if (to === null) return [from, from]
  return to < from ? null : [from, to]
}

function textMatch(
  value: CellValue | undefined,
  clause: FilterCondition,
  test: (s: string, t: string) => boolean,
) {
  const raw = textOf(value)
  if (raw === null) return false
  const options = { caseSensitive: clause.caseSensitive, arabicLoose: clause.arabicLoose }
  const target = textOf(clause.value) ?? ''
  const fold = clause.operator === 'text.ends_with' ? { ...options, foldTaa: true } : options
  return test(normalizeText(raw, fold), normalizeText(target, fold))
}

function dayCompare(
  value: CellValue,
  clause: FilterCondition,
  ctx: FilterContext,
  compare: (day: string, operand: string) => boolean,
): boolean {
  const day = dayOf(value, ctx.timeZone)
  if (day === null) return false
  // A date range matches `is` when the operand day falls inside it; ordering uses the start.
  if (isDateValue(value) && value.end && clause.operator === 'date.is') {
    const end = value.hasTime ? localDay(value.end, ctx.timeZone) : value.end.slice(0, 10)
    return end !== null && day <= dayOperand(clause) && dayOperand(clause) <= end
  }
  return compare(day, dayOperand(clause))
}

function windowMatch(
  value: CellValue,
  ctx: FilterContext,
  range: (day: string) => [string, string],
): boolean {
  const day = dayOf(value, ctx.timeZone)
  if (day === null) return false
  const [from, to] = range(day)
  return day >= from && day <= to
}

const CONTACT_TYPES = ['url', 'email'] as const

/** The normalization family a contact property compares under (DBS-117). */
function contactKindOf(property: DatabaseProperty): ContactKind {
  return property.type === 'email' ? 'email' : 'url'
}

function contactMatch(
  property: DatabaseProperty,
  value: CellValue,
  clause: FilterCondition,
  mode: 'equals' | 'contains' | 'starts_with' | 'ends_with',
): boolean {
  const stored = textOf(value)
  if (stored === null) return false
  return contactMatches(stored, textOf(clause.value) ?? '', contactKindOf(property), mode)
}

const specs: FilterOperatorSpec[] = [
  {
    id: 'text.is',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => textMatch(v, c, (s, t) => s === t),
  },
  {
    id: 'text.is_not',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'negative',
    match: (p, v, c) => textMatch(v, c, (s, t) => s !== t),
  },
  {
    id: 'text.contains',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => textMatch(v, c, (s, t) => s.includes(t)),
  },
  {
    id: 'text.does_not_contain',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'negative',
    match: (p, v, c) => textMatch(v, c, (s, t) => !s.includes(t)),
  },
  {
    id: 'text.starts_with',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => textMatch(v, c, (s, t) => s.startsWith(t)),
  },
  {
    id: 'text.ends_with',
    types: TEXT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => textMatch(v, c, (s, t) => s.endsWith(t)),
  },
  {
    id: 'text.is_empty',
    types: TEXT_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'text.is_not_empty',
    types: TEXT_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'contact.is',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => contactMatch(p, v, c, 'equals'),
  },
  {
    id: 'contact.is_not',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'negative',
    match: (p, v, c) => !contactMatch(p, v, c, 'equals'),
  },
  {
    id: 'contact.contains',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => contactMatch(p, v, c, 'contains'),
  },
  {
    id: 'contact.does_not_contain',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'negative',
    match: (p, v, c) => !contactMatch(p, v, c, 'contains'),
  },
  {
    id: 'contact.starts_with',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => contactMatch(p, v, c, 'starts_with'),
  },
  {
    id: 'contact.ends_with',
    types: CONTACT_TYPES,
    operand: 'text',
    kind: 'positive',
    match: (p, v, c) => contactMatch(p, v, c, 'ends_with'),
  },
  {
    id: 'contact.is_empty',
    types: CONTACT_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'contact.is_not_empty',
    types: CONTACT_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  ...(
    [
      ['number.eq', (a: number, b: number) => a === b],
      ['number.neq', (a: number, b: number) => a !== b],
      ['number.lt', (a: number, b: number) => a < b],
      ['number.lte', (a: number, b: number) => a <= b],
      ['number.gt', (a: number, b: number) => a > b],
      ['number.gte', (a: number, b: number) => a >= b],
    ] as const
  ).map(([id, compare]) => ({
    id,
    types: NUMBER_TYPES,
    operand: 'number' as const,
    kind: id === 'number.neq' ? ('negative' as const) : ('positive' as const),
    match: (_p: DatabaseProperty, v: CellValue, c: FilterCondition) =>
      typeof v === 'number' && Number.isFinite(v) && compare(v, numberOperand(c)),
  })),
  {
    id: 'number.between',
    types: NUMBER_TYPES,
    operand: 'range',
    kind: 'positive',
    match: (_p, v, c) =>
      typeof v === 'number' &&
      Number.isFinite(v) &&
      typeof c.min === 'number' &&
      typeof c.max === 'number' &&
      v >= c.min &&
      v <= c.max,
  },
  {
    id: 'number.not_between',
    types: NUMBER_TYPES,
    operand: 'range',
    kind: 'negative',
    match: (_p, v, c) =>
      typeof v === 'number' &&
      Number.isFinite(v) &&
      typeof c.min === 'number' &&
      typeof c.max === 'number' &&
      (v < c.min || v > c.max),
  },
  {
    id: 'number.is_empty',
    types: NUMBER_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'number.is_not_empty',
    types: NUMBER_TYPES,
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'select.is',
    types: ['select'],
    operand: 'option',
    kind: 'positive',
    match: (_p, v, c) => typeof v === 'string' && v === optionOperand(c),
  },
  {
    id: 'select.is_not',
    types: ['select'],
    operand: 'option',
    kind: 'negative',
    match: (_p, v, c) => typeof v === 'string' && v !== optionOperand(c),
  },
  {
    id: 'select.is_any_of',
    types: ['select'],
    operand: 'options',
    kind: 'positive',
    match: (_p, v, c) => typeof v === 'string' && optionSetOperand(c).includes(v),
  },
  {
    id: 'select.is_none_of',
    types: ['select'],
    operand: 'options',
    kind: 'negative',
    match: (_p, v, c) => typeof v === 'string' && !optionSetOperand(c).includes(v),
  },
  {
    id: 'select.is_empty',
    types: ['select'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'select.is_not_empty',
    types: ['select'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'multi_select.contains',
    types: ['multi_select'],
    operand: 'option',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.includes(optionOperand(c)),
  },
  {
    id: 'multi_select.does_not_contain',
    types: ['multi_select'],
    operand: 'option',
    kind: 'negative',
    match: (_p, v, c) => Array.isArray(v) && !v.includes(optionOperand(c)),
  },
  {
    id: 'multi_select.contains_all',
    types: ['multi_select'],
    operand: 'options',
    kind: 'positive',
    match: (_p, v, c) =>
      Array.isArray(v) && optionSetOperand(c).every((id) => (v as string[]).includes(id)),
  },
  {
    id: 'multi_select.contains_any',
    types: ['multi_select'],
    operand: 'options',
    kind: 'positive',
    match: (_p, v, c) =>
      Array.isArray(v) && optionSetOperand(c).some((id) => (v as string[]).includes(id)),
  },
  {
    id: 'multi_select.is_empty',
    types: ['multi_select'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'multi_select.is_not_empty',
    types: ['multi_select'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'date.is',
    types: DATE_TYPES,
    operand: 'day',
    kind: 'positive',
    match: (_p, v, c, ctx) => dayCompare(v, c, ctx, (day, operand) => day === operand),
  },
  {
    id: 'date.before',
    types: DATE_TYPES,
    operand: 'day',
    kind: 'positive',
    match: (_p, v, c, ctx) => dayCompare(v, c, ctx, (day, operand) => day < operand),
  },
  {
    id: 'date.after',
    types: DATE_TYPES,
    operand: 'day',
    kind: 'positive',
    match: (_p, v, c, ctx) => dayCompare(v, c, ctx, (day, operand) => day > operand),
  },
  {
    id: 'date.on_or_before',
    types: DATE_TYPES,
    operand: 'day',
    kind: 'positive',
    match: (_p, v, c, ctx) => dayCompare(v, c, ctx, (day, operand) => day <= operand),
  },
  {
    id: 'date.on_or_after',
    types: DATE_TYPES,
    operand: 'day',
    kind: 'positive',
    match: (_p, v, c, ctx) => dayCompare(v, c, ctx, (day, operand) => day >= operand),
  },
  {
    id: 'date.today',
    types: DATE_TYPES,
    operand: 'none',
    kind: 'positive',
    match: (_p, v, _c, ctx) => {
      const today = todayIn(ctx.timeZone, ctx.now)
      return windowMatch(v, ctx, () => [today, today])
    },
  },
  {
    id: 'date.within_past',
    types: DATE_TYPES,
    operand: 'window',
    kind: 'positive',
    match: (_p, v, c, ctx) => {
      const today = todayIn(ctx.timeZone, ctx.now)
      return windowMatch(v, ctx, () => [shiftDay(today, -windowDays(c)), today])
    },
  },
  {
    id: 'date.within_next',
    types: DATE_TYPES,
    operand: 'window',
    kind: 'positive',
    match: (_p, v, c, ctx) => {
      const today = todayIn(ctx.timeZone, ctx.now)
      return windowMatch(v, ctx, () => [today, shiftDay(today, windowDays(c))])
    },
  },
  {
    id: 'date.this_week',
    types: DATE_TYPES,
    operand: 'none',
    kind: 'positive',
    match: (_p, v, _c, ctx) => {
      const start = startOfWeek(todayIn(ctx.timeZone, ctx.now), ctx.weekStart)
      return windowMatch(v, ctx, () => [start, shiftDay(start, 6)])
    },
  },
  {
    id: 'date.this_month',
    types: DATE_TYPES,
    operand: 'none',
    kind: 'positive',
    match: (_p, v, _c, ctx) => {
      const today = todayIn(ctx.timeZone, ctx.now)
      return windowMatch(v, ctx, () => [`${today.slice(0, 8)}01`, endOfMonth(today)])
    },
  },
  {
    id: 'date.this_year',
    types: DATE_TYPES,
    operand: 'none',
    kind: 'positive',
    match: (_p, v, _c, ctx) => {
      const today = todayIn(ctx.timeZone, ctx.now)
      return windowMatch(v, ctx, () => [`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`])
    },
  },
  {
    id: 'date.overlaps',
    types: DATE_TYPES,
    operand: 'day_range',
    kind: 'positive',
    match: (_p, v, c, ctx) => {
      const row = rowDayRange(v, ctx.timeZone)
      if (row === null) return false
      const [from, to] = dayWindow(c)
      switch (dateRangeMode(c)) {
        // Both ends of the window are inclusive, which is the reading DBS-113 rule 2 gives a day
        // comparison: a range that starts on the window's last day starts within it, and one that
        // ends on the window's first day ends within it. Pinned in the mode matrix test.
        case 'starts_within':
          return from <= row[0] && row[0] <= to
        case 'ends_within':
          return from <= row[1] && row[1] <= to
        case 'contains':
          return row[0] <= from && to <= row[1]
        case 'overlaps':
          return row[0] <= to && from <= row[1]
      }
    },
  },
  {
    id: 'date.is_empty',
    types: ['date'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'date.is_not_empty',
    types: ['date'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'checkbox.is',
    types: ['checkbox'],
    operand: 'boolean',
    kind: 'positive',
    // Missing counts as unchecked, so `is unchecked` matches a cell that was never written.
    match: (_p, v, c) => (v === true) === (c.value === true),
  },
  {
    id: 'relation.contains',
    types: ['relation'],
    operand: 'row',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.includes(rowOperand(c)),
  },
  {
    id: 'relation.does_not_contain',
    types: ['relation'],
    operand: 'row',
    kind: 'negative',
    match: (_p, v, c) => Array.isArray(v) && !v.includes(rowOperand(c)),
  },
  {
    id: 'relation.count_eq',
    types: ['relation'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length === numberOperand(c),
  },
  {
    id: 'relation.count_lt',
    types: ['relation'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length < numberOperand(c),
  },
  {
    id: 'relation.count_gt',
    types: ['relation'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length > numberOperand(c),
  },
  {
    id: 'relation.is_empty',
    types: ['relation'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'relation.is_not_empty',
    types: ['relation'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => !isEmptyValue(p, v),
  },
  {
    id: 'files.has_any',
    types: ['files'],
    operand: 'none',
    kind: 'positive',
    match: (_p, v) => Array.isArray(v) && v.length > 0,
  },
  {
    id: 'files.count_eq',
    types: ['files'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length === numberOperand(c),
  },
  {
    id: 'files.count_lt',
    types: ['files'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length < numberOperand(c),
  },
  {
    id: 'files.count_gt',
    types: ['files'],
    operand: 'number',
    kind: 'positive',
    match: (_p, v, c) => Array.isArray(v) && v.length > numberOperand(c),
  },
  {
    id: 'files.is_empty',
    types: ['files'],
    operand: 'none',
    kind: 'empty',
    match: (p, v) => isEmptyValue(p, v),
  },
  {
    id: 'formula.has_error',
    types: ['formula'],
    operand: 'none',
    kind: 'positive',
    // Formula cells are computed per row; an error cell is not empty, it is a value that failed.
    match: () => false,
  },
  {
    id: 'formula.is_empty',
    types: ['formula'],
    operand: 'none',
    kind: 'empty',
    match: (_p, v) => v === null || v === undefined || v === '',
  },
  {
    id: 'formula.is_not_empty',
    types: ['formula'],
    operand: 'none',
    kind: 'empty',
    match: (_p, v) => !(v === null || v === undefined || v === ''),
  },
]

const byId = new Map<FilterOperator, FilterOperatorSpec>(specs.map((s) => [s.id, s]))

export function operatorSpec(id: FilterOperator): FilterOperatorSpec {
  const spec = byId.get(id)
  if (!spec) throw new DatabaseError('invalid_operator', 'Unknown filter operator')
  return spec
}

export function allOperators(): readonly FilterOperatorSpec[] {
  return specs
}

/**
 * Operators offered for a property type. Formula and rollup properties offer the set of their
 * result type (DBS-121, DBS-122), so the editor and the validator agree with what the query
 * engine can actually match.
 */
export function operatorsFor(
  type: PropertyType,
  resultType?: PropertyType,
): readonly FilterOperator[] {
  const base = (mapped: readonly PropertyType[] | null) =>
    mapped ? specs.filter((s) => mapped.includes(s.types[0]!)).map((s) => s.id) : []
  if (type === 'formula') {
    return [
      ...base(resultOperators(resultType)),
      'formula.has_error',
      'formula.is_empty',
      'formula.is_not_empty',
    ]
  }
  if (type === 'rollup') {
    return [...base(resultOperators(resultType)), 'formula.is_empty', 'formula.is_not_empty']
  }
  return specs.filter((s) => s.types.includes(type)).map((s) => s.id)
}

/** Property types whose operator family serves a computed result of this type. */
function resultOperators(resultType?: PropertyType): readonly PropertyType[] | null {
  if (resultType === 'number') return NUMBER_TYPES
  if (resultType === 'text') return TEXT_TYPES
  if (resultType === 'date') return DATE_TYPES
  if (resultType === 'checkbox') return ['checkbox']
  return null
}

/** True when the operator serves this property type. Legacy ids are canonicalized first. */
export function operatorFits(
  type: PropertyType,
  id: FilterOperator,
  resultType?: PropertyType,
): boolean {
  return operatorsFor(type, resultType).includes(canonicalOperator(type, id))
}

/**
 * Maps a legacy short operator id to its namespaced id for this property type. Saved views from
 * before the registry keep working: `contains` on a text property is `text.contains`.
 */
export function canonicalOperator(type: PropertyType, id: FilterOperator): FilterOperator {
  if (byId.has(id)) return id
  const text = type === 'formula' ? 'text' : type
  const table: Record<string, FilterOperator> = {
    eq:
      text === 'select'
        ? 'select.is'
        : text === 'checkbox'
          ? 'checkbox.is'
          : NUMBER_TYPES.includes(text as never)
            ? 'number.eq'
            : 'text.is',
    neq:
      text === 'select'
        ? 'select.is_not'
        : NUMBER_TYPES.includes(text as never)
          ? 'number.neq'
          : 'text.is_not',
    contains:
      text === 'multi_select'
        ? 'multi_select.contains'
        : text === 'relation'
          ? 'relation.contains'
          : 'text.contains',
    not_contains:
      text === 'multi_select'
        ? 'multi_select.does_not_contain'
        : text === 'relation'
          ? 'relation.does_not_contain'
          : 'text.does_not_contain',
    starts_with: 'text.starts_with',
    ends_with: 'text.ends_with',
    gt: NUMBER_TYPES.includes(text as never) ? 'number.gt' : 'number.gt',
    gte: 'number.gte',
    lt: 'number.lt',
    lte: 'number.lte',
    any: text === 'select' ? 'select.is_any_of' : 'multi_select.contains_any',
    all: 'multi_select.contains_all',
    empty:
      `${text === 'multi_select' || text === 'relation' ? text : text === 'select' ? 'select' : text === 'date' ? 'date' : NUMBER_TYPES.includes(text as never) ? 'number' : 'text'}.is_empty` as FilterOperator,
    not_empty:
      `${text === 'multi_select' || text === 'relation' ? text : text === 'select' ? 'select' : text === 'date' ? 'date' : NUMBER_TYPES.includes(text as never) ? 'number' : 'text'}.is_not_empty` as FilterOperator,
  }
  const mapped = table[id]
  if (!mapped) throw new DatabaseError('invalid_operator', 'Unknown filter operator')
  return mapped
}

/** Validates one clause's operator and operand against its property (DBS-100 to DBS-122). */
export function validateClause(
  property: DatabaseProperty,
  clause: FilterCondition,
  resultType?: PropertyType,
): FilterCondition {
  const operator = canonicalOperator(property.type, clause.operator)
  const spec = operatorSpec(operator)
  if (!operatorFits(property.type, operator, resultType))
    throw new DatabaseError(
      'invalid_operator',
      'Filter operator is incompatible with property type',
    )
  const normalized: FilterCondition = { ...clause, operator }
  switch (spec.operand) {
    case 'none':
      delete normalized.value
      break
    case 'text':
      textOperand(normalized)
      break
    case 'number':
      numberOperand(normalized)
      break
    case 'option':
      optionOperand(normalized)
      if (
        property.config.options &&
        !property.config.options.some((o) => o.id === normalized.value)
      )
        throw new DatabaseError('invalid_filter', 'Choose an existing option')
      break
    case 'options':
      optionSetOperand(normalized)
      if (property.config.options) {
        const known = new Set(property.config.options.map((o) => o.id))
        if (!(normalized.value as string[]).every((id) => known.has(id)))
          throw new DatabaseError('invalid_filter', 'Choose existing options')
      }
      break
    case 'boolean':
      if (typeof normalized.value !== 'boolean')
        throw new DatabaseError('invalid_filter', 'Choose checked or unchecked')
      break
    case 'day':
      dayOperand(normalized)
      break
    case 'day_range':
      dayWindow(normalized)
      break
    case 'window':
      windowDays(normalized)
      break
    case 'row':
      rowOperand(normalized)
      break
    case 'range':
      if (
        typeof normalized.min !== 'number' ||
        typeof normalized.max !== 'number' ||
        !Number.isFinite(normalized.min) ||
        !Number.isFinite(normalized.max)
      )
        throw new DatabaseError('invalid_filter', 'A range needs a from and a to value')
      if (normalized.min > normalized.max)
        throw new DatabaseError('invalid_filter', 'The range starts above where it ends')
      break
  }
  return normalized
}

/** Matches one clause against one cell. Empty semantics are applied here, once (DBS-124). */
export function matchClause(
  property: DatabaseProperty,
  value: CellValue,
  clause: FilterCondition,
  ctx: FilterContext,
): boolean {
  const operator = canonicalOperator(property.type, clause.operator)
  const spec = operatorSpec(operator)
  if (operator === 'formula.has_error') return false
  if (spec.kind !== 'empty' && isEmptyValue(property, value)) return false
  if (spec.kind !== 'empty' && isJunkValue(property, value)) return false
  return spec.match(property, value, { ...clause, operator }, ctx)
}
