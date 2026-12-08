import { formatDate, formatTime } from '../i18n/index'
import { withNumberingSystem, type NumeralPreference } from '../i18n/format-options'
import { operatorsFor } from './operators'
import { DATABASE_REFUSAL_KEYS } from './refusals'
import {
  formatAutoNumber,
  isIdProperty,
  validateAutoNumberConfig,
  validateAutoNumberValue,
} from './autonumber'
import { supportsUnique } from './uniqueness'
import { validateRelationConfig, validateRelationValue } from './relation'
import { BUTTON_ACTIONS, ROLLUP_AGGREGATIONS } from './types'
import {
  DATABASE_LIMITS,
  DatabaseError,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DateValue,
  type FilterOperator,
  type PropertyConfig,
  type PropertyType,
} from './types'

export interface PropertySpec {
  type: PropertyType
  computed: boolean
  /** Stored, but assigned by the server rather than typed into a cell (DBS-191). */
  readOnly?: boolean
  operators: readonly FilterOperator[]
  validate(value: unknown, config: PropertyConfig): void
}
const textOps: FilterOperator[] = [
  'eq',
  'neq',
  'contains',
  'not_contains',
  'starts_with',
  'ends_with',
  'empty',
  'not_empty',
]
const orderOps: FilterOperator[] = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'empty', 'not_empty']
/**
 * Refuses a value. `messageKey` is the catalog key for the same sentence when this refusal is one a
 * person reads rather than one only a developer sees; most of these have no key yet, and a caller
 * that shows the message falls back to the English it already has (#3391).
 */
function invalid(message: string, messageKey?: string): never {
  throw new DatabaseError('invalid_value', message, messageKey)
}
function text(value: unknown) {
  if (
    typeof value !== 'string' ||
    new TextEncoder().encode(value).byteLength > DATABASE_LIMITS.textBytes
  )
    invalid('Text must fit within 100 KB', DATABASE_REFUSAL_KEYS.textTooLong)
}
function option(value: unknown, config: PropertyConfig) {
  if (typeof value !== 'string' || !config.options?.some((o) => o.id === value))
    invalid(
      'Select value must reference a defined option',
      DATABASE_REFUSAL_KEYS.selectValueNotAnOption,
    )
}
function datePart(value: unknown, timed: boolean): number {
  if (typeof value !== 'string') invalid('Date must be text')
  if (timed) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value))
      invalid('Timed dates need seconds and an explicit offset')
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid('All-day dates use YYYY-MM-DD')
  if (timed) {
    const hour = Number(value.slice(11, 13)),
      minute = Number(value.slice(14, 16)),
      second = Number(value.slice(17, 19))
    if (hour > 23 || minute > 59 || second > 59)
      invalid('Invalid clock time', DATABASE_REFUSAL_KEYS.clockTimeNotATime)
    if (!value.endsWith('Z')) {
      const offset = value.slice(-6)
      if (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4, 6)) > 59)
        invalid('Invalid offset')
    }
  }
  const day = value.slice(0, 10)
  const stamp = Date.parse(day + 'T00:00:00Z')
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== day)
    invalid('Date is not a calendar day', DATABASE_REFUSAL_KEYS.dateNotACalendarDay)
  const n = timed ? Date.parse(value) : stamp
  if (!Number.isFinite(n)) invalid('Invalid timestamp')
  return n
}
function date(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Expected a date object')
  const d = value as DateValue
  if (
    typeof d.hasTime !== 'boolean' ||
    Object.keys(d).some((k) => !['start', 'end', 'hasTime', 'tz'].includes(k))
  )
    invalid('Invalid date shape')
  const start = datePart(d.start, d.hasTime)
  if (d.end !== undefined && datePart(d.end, d.hasTime) < start)
    invalid('Date range ends before it starts', DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart)
  if (d.tz !== undefined) {
    if (typeof d.tz !== 'string')
      invalid('Timezone must be an IANA name', DATABASE_REFUSAL_KEYS.timezoneNotKnown)
    try {
      new Intl.DateTimeFormat('en', { timeZone: d.tz })
    } catch {
      invalid('Invalid timezone', DATABASE_REFUSAL_KEYS.timezoneNotKnown)
    }
  }
}
const specs: PropertySpec[] = [
  // A URL or email cell holds the typed string as it is. An unsafe or malformed value is kept as
  // plain text and never becomes a link (link-values.ts, DBS-016), so writing it is not refused.
  ...(['title', 'text', 'url', 'email'] as const).map((type) => ({
    type,
    computed: false,
    operators: textOps,
    validate: text,
  })),
  {
    type: 'number',
    computed: false,
    operators: orderOps,
    validate(value) {
      if (typeof value !== 'number' || !Number.isFinite(value))
        invalid('Number must be finite', DATABASE_REFUSAL_KEYS.numberNotFinite)
    },
  },
  {
    type: 'select',
    computed: false,
    operators: ['eq', 'neq', 'empty', 'not_empty'],
    validate: option,
  },
  {
    type: 'multi_select',
    computed: false,
    operators: ['any', 'all', 'not_contains', 'empty', 'not_empty'],
    validate(value, config) {
      if (
        !Array.isArray(value) ||
        value.length > DATABASE_LIMITS.options ||
        new Set(value).size !== value.length
      )
        invalid('Multi-select needs unique option ids')
      value.forEach((v) => option(v, config))
    },
  },
  { type: 'date', computed: false, operators: orderOps, validate: date },
  {
    type: 'checkbox',
    computed: false,
    operators: ['eq', 'neq', 'empty', 'not_empty'],
    validate(value) {
      if (typeof value !== 'boolean') invalid('Checkbox must be boolean')
    },
  },
  {
    type: 'formula',
    computed: true,
    operators: operatorsFor('formula'),
    validate() {
      invalid(
        'A formula is computed and cannot be written as a cell',
        DATABASE_REFUSAL_KEYS.formulaCellNotWritable,
      )
    },
  },
  {
    type: 'relation',
    computed: false,
    operators: operatorsFor('relation'),
    validate(value, config) {
      validateRelationValue(value)
      if (config.cardinality === 'one' && (value as string[]).length > 1)
        invalid('This relation holds one row', DATABASE_REFUSAL_KEYS.relationHoldsOneRow)
    },
  },
  {
    type: 'rollup',
    computed: true,
    operators: operatorsFor('rollup'),
    validate() {
      invalid(
        'A rollup is computed and cannot be written as a cell',
        DATABASE_REFUSAL_KEYS.rollupCellNotWritable,
      )
    },
  },
  ...(['unique_id', 'auto_number'] as const).map((type) => ({
    type,
    // The value is stored per row and assigned by the server, so it is not computed on read.
    computed: false,
    readOnly: true,
    operators: operatorsFor(type),
    validate(value: unknown, config: PropertyConfig) {
      validateAutoNumberValue(value)
      validateAutoNumberConfig(config)
    },
  })),
  {
    type: 'button',
    // A button holds no value: it runs an action, so it is never a cell anyone writes (DBS-190).
    computed: true,
    readOnly: true,
    operators: [],
    validate() {
      invalid('A button holds no value', DATABASE_REFUSAL_KEYS.buttonCellNotWritable)
    },
  },
  ...(['created_time', 'edited_time'] as const).map((type) => ({
    type,
    computed: true,
    operators: orderOps,
    validate(value: unknown) {
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
        invalid('Timestamp must be a nonnegative safe integer')
    },
  })),
]
/** Fixed built-in registry. Runtime plugin code and schema conversion are not accepted. */
export function propertySpec(type: PropertyType): PropertySpec {
  const found = specs.find((s) => s.type === type)
  if (!found) throw new DatabaseError('unknown_type', 'Unknown database property type')
  return { ...found, operators: [...found.operators] }
}
export interface PropertyConfigOptions {
  /** A stored config can name an aggregation this build does not know; loading tolerates it. */
  tolerateUnknownAggregation?: boolean
}

export function validatePropertyConfig(
  type: PropertyType,
  config: PropertyConfig,
  options: PropertyConfigOptions = {},
): void {
  propertySpec(type)
  if (!config || typeof config !== 'object' || Array.isArray(config))
    invalid('Property config must be an object')
  // `required` and `rules` are write-path policy (DBS-464, DBS-466) and belong to every type that
  // a person can write, which excludes the computed ones: a formula cannot be required, because
  // there is nothing to fill in.
  const common = ['required', 'rules']
  // `unique` is a constraint, so only the types that hold one comparable value take it (DBS-465
  // rule 1). Multi-value types are excluded: a set has no single value to compare.
  const uniqueKey = supportsUnique(type) ? ['unique'] : []
  const allowed =
    type === 'number'
      ? [...common, ...uniqueKey, 'format', 'decimals', 'currency']
      : ['select', 'multi_select'].includes(type)
        ? [...common, ...uniqueKey, 'options']
        : type === 'formula'
          ? ['formula']
          : type === 'relation'
            ? [...common, ...uniqueKey, 'relationId', 'cardinality']
            : type === 'rollup'
              ? ['relationId', 'targetPropertyId', 'aggregation']
              : isIdProperty(type)
                ? [...common, ...uniqueKey, 'prefix', 'digits']
                : type === 'button'
                  ? ['label', 'action', 'urlTemplate', 'automationId', 'templateId', 'confirm']
                  : [...common, ...uniqueKey]
  if (Object.keys(config).some((k) => !allowed.includes(k)))
    invalid('Config is not valid for this property type')
  if (type === 'select' || type === 'multi_select') {
    if (!Array.isArray(config.options) || config.options.length > DATABASE_LIMITS.options)
      invalid(
        'Select config needs at most 1000 options',
        DATABASE_REFUSAL_KEYS.selectOptionCapReached,
      )
    const ids = new Set<string>()
    for (const o of config.options) {
      if (
        !o ||
        typeof o.id !== 'string' ||
        !o.id ||
        o.id.length > 100 ||
        ids.has(o.id) ||
        typeof o.label !== 'string' ||
        !o.label.trim() ||
        o.label.length > 200 ||
        typeof o.color !== 'string' ||
        !/^[a-z][a-z0-9-]{0,31}$/.test(o.color)
      )
        invalid('Invalid or duplicate select option', DATABASE_REFUSAL_KEYS.selectOptionNotValid)
      ids.add(o.id)
    }
  }
  if (type === 'formula') {
    if (typeof config.formula !== 'string' || config.formula.length > 100_000)
      invalid(
        'Formula config needs formula text of at most 100000 characters',
        DATABASE_REFUSAL_KEYS.formulaTextTooLong,
      )
  }
  if (type === 'relation') validateRelationConfig(config)
  if (type === 'rollup') {
    if (typeof config.relationId !== 'string' || !config.relationId)
      invalid('A rollup needs a relation property', DATABASE_REFUSAL_KEYS.rollupNeedsRelation)
    if (config.aggregation === undefined) invalid('Unknown aggregation')
    if (!ROLLUP_AGGREGATIONS.includes(config.aggregation)) {
      if (!options.tolerateUnknownAggregation) invalid('Unknown aggregation')
    } else if (config.aggregation !== 'count_all' && typeof config.targetPropertyId !== 'string')
      invalid(
        'This aggregation needs a target property',
        DATABASE_REFUSAL_KEYS.aggregationNeedsTarget,
      )
  }
  if (type === 'number') {
    if (config.format !== undefined && !['plain', 'percent', 'currency'].includes(config.format))
      invalid('Unknown number format')
    if (
      config.decimals !== undefined &&
      (!Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 20)
    )
      invalid('Decimals must be from 0 to 20', DATABASE_REFUSAL_KEYS.decimalsOutOfRange)
    if (config.currency !== undefined && !/^[A-Z]{3}$/.test(config.currency))
      invalid('Currency must be a three-letter ISO code', DATABASE_REFUSAL_KEYS.currencyCodeShape)
    if (config.format === 'currency' && !config.currency)
      invalid('Currency format requires a code', DATABASE_REFUSAL_KEYS.currencyCodeMissing)
  }
  if (type === 'button') validateButtonConfig(config)
}

/** A button's config is its action (DBS-190 rule 1): every action needs its own target. */
function validateButtonConfig(config: PropertyConfig): void {
  if (typeof config.label !== 'string' || !config.label.trim() || config.label.length > 100)
    invalid(
      'A button needs a label of at most 100 characters',
      DATABASE_REFUSAL_KEYS.buttonLabelTooLong,
    )
  if (config.action === undefined || !BUTTON_ACTIONS.includes(config.action))
    invalid('A button needs a known action', DATABASE_REFUSAL_KEYS.buttonActionUnknown)
  if (config.action === 'open_url') {
    if (typeof config.urlTemplate !== 'string' || !config.urlTemplate.trim())
      invalid(
        'An open-url button needs a URL template',
        DATABASE_REFUSAL_KEYS.buttonNeedsUrlTemplate,
      )
    if (config.urlTemplate.length > 2000)
      invalid('URL template is too long', DATABASE_REFUSAL_KEYS.urlTemplateTooLong)
  }
  if (
    config.action === 'run_automation' &&
    (typeof config.automationId !== 'string' || !config.automationId)
  )
    invalid(
      'A run-automation button needs an automation',
      DATABASE_REFUSAL_KEYS.buttonNeedsAutomation,
    )
  if (
    config.action === 'create_row' &&
    (typeof config.templateId !== 'string' || !config.templateId)
  )
    invalid('A create-row button needs a template', DATABASE_REFUSAL_KEYS.buttonNeedsTemplate)
  if (
    config.confirm !== undefined &&
    (typeof config.confirm !== 'string' || config.confirm.length > 300)
  )
    invalid('Confirm text must be at most 300 characters', DATABASE_REFUSAL_KEYS.confirmTextTooLong)
}
export function validateCell(
  property: DatabaseProperty,
  value: unknown,
): asserts value is CellValue {
  if (value === null) {
    if (property.type === 'title')
      invalid('Title cannot be null', DATABASE_REFUSAL_KEYS.titleCannotBeEmpty)
    return
  }
  propertySpec(property.type).validate(value, property.config)
}
export function cellValue(row: DatabaseRow, p: DatabaseProperty): CellValue {
  if (p.type === 'title') return row.title
  if (p.type === 'created_time') return row.createdAt
  if (p.type === 'edited_time') return row.updatedAt
  return row.values[p.id] ?? null
}
/** Renders one cell date; the app's own date helper when the caller has one. */
export type CellDateFormatter = (date: Date, options?: Intl.DateTimeFormatOptions) => string

const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/
const dateTimeParts = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/

/**
 * The wall clock a stored date value names, as a Date in UTC so formatting it
 * with `timeZone: 'UTC'` shows that clock and nothing shifts with the viewer.
 * A value with a timezone formats the instant in that zone instead.
 */
function storedClock(iso: string, tz?: string): { date: Date; timeZone: string } | null {
  // A zone plus an offset names a real instant: show that zone's clock.
  const instant = new Date(iso)
  if (tz && dateTimeParts.test(iso) && !Number.isNaN(instant.getTime()))
    return { date: instant, timeZone: tz }
  const parts = dateTimeParts.exec(iso)
  if (parts)
    return {
      date: new Date(Date.UTC(+parts[1]!, +parts[2]! - 1, +parts[3]!, +parts[4]!, +parts[5]!)),
      timeZone: 'UTC',
    }
  const day = dateOnly.exec(iso)
  if (day) return { date: new Date(Date.UTC(+day[1]!, +day[2]! - 1, +day[3]!)), timeZone: 'UTC' }
  const parsed = new Date(iso)
  return Number.isNaN(parsed.getTime()) ? null : { date: parsed, timeZone: 'UTC' }
}

/**
 * A stored date value as people read it: the locale's month names through the
 * date and time helpers, Gregorian calendar, the wall clock that was stored.
 * The stored value is untouched, and a value the helpers cannot read keeps its
 * stored text so nothing is lost on screen.
 */
export function dateCellText(
  value: DateValue,
  locale = 'en',
  numerals?: NumeralPreference | string | null,
  format?: CellDateFormatter,
): string {
  const one = (iso: string): string => {
    const clock = storedClock(iso, value.hasTime ? value.tz : undefined)
    if (!clock) return iso
    const timeZone = clock.timeZone
    if (value.hasTime) {
      const options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone,
      }
      return format
        ? format(clock.date, options)
        : formatTime(clock.date, locale, { ...options, calendar: 'gregory' }, numerals)
    }
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone,
    }
    return format
      ? format(clock.date, options)
      : formatDate(clock.date, locale, { ...options, calendar: 'gregory' }, numerals)
  }
  const start = one(value.start)
  return value.end ? `${start} / ${one(value.end)}` : start
}

export function cellText(
  row: DatabaseRow,
  p: DatabaseProperty,
  locale = 'en',
  numerals?: NumeralPreference | string | null,
  dateFormatter?: CellDateFormatter,
): string {
  const value = cellValue(row, p)
  if (value === null) return ''
  if (p.type === 'relation') {
    // Titles come from the caller's resolver; the data path keeps the stored ids.
    const ids = Array.isArray(value) ? value : []
    return ids.join(', ')
  }
  if (p.type === 'files') {
    // A files cell holds `workspace_files.id` values. The data path (copy, CSV, search) keeps the
    // ids, the way relation does; only the screens resolve them to names.
    return (Array.isArray(value) ? value : []).map(String).join(', ')
  }
  if (isIdProperty(p.type))
    return typeof value === 'number' ? formatAutoNumber(value, p.config) : ''
  if (p.type === 'select' || p.type === 'multi_select')
    return (Array.isArray(value) ? value : [value])
      .map((id) => p.config.options?.find((o) => o.id === id)?.label ?? '')
      .join(', ')
  if (p.type === 'date') {
    const d = value as DateValue
    // Data paths (search, grouping, CSV) keep the stored text; screens pass a formatter.
    if (!dateFormatter) return d.start + (d.end ? ` / ${d.end}` : '')
    return dateCellText(d, locale, numerals, dateFormatter)
  }
  if (typeof value === 'number')
    return new Intl.NumberFormat(
      numerals ? withNumberingSystem(locale, numerals) : locale,
      p.type === 'number'
        ? {
            style:
              p.config.format === 'currency'
                ? 'currency'
                : p.config.format === 'percent'
                  ? 'percent'
                  : 'decimal',
            currency: p.config.currency,
            maximumFractionDigits: p.config.decimals ?? 6,
          }
        : {},
    ).format(value)
  return String(value)
}
