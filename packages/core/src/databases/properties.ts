import { withNumberingSystem, type NumeralPreference } from '../i18n/format-options'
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
function invalid(message: string): never {
  throw new DatabaseError('invalid_value', message)
}
function text(value: unknown) {
  if (
    typeof value !== 'string' ||
    new TextEncoder().encode(value).byteLength > DATABASE_LIMITS.textBytes
  )
    invalid('Text must fit within 100 KB')
}
function option(value: unknown, config: PropertyConfig) {
  if (typeof value !== 'string' || !config.options?.some((o) => o.id === value))
    invalid('Select value must reference a defined option')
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
    if (hour > 23 || minute > 59 || second > 59) invalid('Invalid clock time')
    if (!value.endsWith('Z')) {
      const offset = value.slice(-6)
      if (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4, 6)) > 59)
        invalid('Invalid offset')
    }
  }
  const day = value.slice(0, 10)
  const stamp = Date.parse(day + 'T00:00:00Z')
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== day)
    invalid('Date is not a calendar day')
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
    invalid('Date range ends before it starts')
  if (d.tz !== undefined) {
    if (typeof d.tz !== 'string') invalid('Timezone must be an IANA name')
    try {
      new Intl.DateTimeFormat('en', { timeZone: d.tz })
    } catch {
      invalid('Invalid timezone')
    }
  }
}
const specs: PropertySpec[] = [
  ...(['title', 'text'] as const).map((type) => ({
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
      if (typeof value !== 'number' || !Number.isFinite(value)) invalid('Number must be finite')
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
export function validatePropertyConfig(type: PropertyType, config: PropertyConfig): void {
  propertySpec(type)
  if (!config || typeof config !== 'object' || Array.isArray(config))
    invalid('Property config must be an object')
  const allowed =
    type === 'number'
      ? ['format', 'decimals', 'currency']
      : ['select', 'multi_select'].includes(type)
        ? ['options']
        : []
  if (Object.keys(config).some((k) => !allowed.includes(k)))
    invalid('Config is not valid for this property type')
  if (type === 'select' || type === 'multi_select') {
    if (!Array.isArray(config.options) || config.options.length > DATABASE_LIMITS.options)
      invalid('Select config needs at most 1000 options')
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
        invalid('Invalid or duplicate select option')
      ids.add(o.id)
    }
  }
  if (type === 'number') {
    if (config.format !== undefined && !['plain', 'percent', 'currency'].includes(config.format))
      invalid('Unknown number format')
    if (
      config.decimals !== undefined &&
      (!Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 20)
    )
      invalid('Decimals must be from 0 to 20')
    if (config.currency !== undefined && !/^[A-Z]{3}$/.test(config.currency))
      invalid('Currency must be a three-letter ISO code')
    if (config.format === 'currency' && !config.currency) invalid('Currency format requires a code')
  }
}
export function validateCell(
  property: DatabaseProperty,
  value: unknown,
): asserts value is CellValue {
  if (value === null) {
    if (property.type === 'title') invalid('Title cannot be null')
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
export function cellText(
  row: DatabaseRow,
  p: DatabaseProperty,
  locale = 'en',
  numerals?: NumeralPreference | string | null,
): string {
  const value = cellValue(row, p)
  if (value === null) return ''
  if (p.type === 'select' || p.type === 'multi_select')
    return (Array.isArray(value) ? value : [value])
      .map((id) => p.config.options?.find((o) => o.id === id)?.label ?? '')
      .join(', ')
  if (p.type === 'date') {
    const d = value as DateValue
    return d.start + (d.end ? ` / ${d.end}` : '')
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
