import { DatabaseError, type CellValue, type DatabaseProperty } from './types'
import { validateCell } from './properties'

export interface ImportLocale {
  decimal: '.' | ','
  dateOrder: 'iso' | 'dmy' | 'mdy'
}
export const DEFAULT_IMPORT_LOCALE: ImportLocale = { decimal: '.', dateOrder: 'iso' }
export function latinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) - (c <= '٩' ? 0x660 : 0x6f0)))
}
export function parseImportNumber(raw: string, decimal: '.' | ','): number {
  const input = latinDigits(raw.trim()).replace(/٫/g, '.').replace(/٬/g, ',')
  const point = decimal === '.' ? '\\.' : ','
  const thousands = decimal === '.' ? ',' : '\\.'
  const pattern = new RegExp(`^[+-]?(?:\\d+|\\d{1,3}(?:${thousands}\\d{3})+)(?:${point}\\d+)?$`)
  if (!pattern.test(input))
    throw new DatabaseError('bad_number', 'Choose the matching decimal style')
  const normalized = input
    .split(decimal === '.' ? ',' : '.')
    .join('')
    .replace(decimal, '.')
  const n = Number(normalized)
  if (!Number.isFinite(n)) throw new DatabaseError('bad_number', 'Number must be finite')
  return n
}
export function parseImportDate(raw: string, order: ImportLocale['dateOrder']): CellValue {
  const input = latinDigits(raw.trim())
  if (input.includes(' / ')) {
    const parts = input.split(' / ')
    if (parts.length !== 2) throw new DatabaseError('bad_date', 'Invalid date range')
    const start = parseImportDate(parts[0], order) as import('./types').DateValue
    const end = parseImportDate(parts[1], order) as import('./types').DateValue
    if (start.hasTime !== end.hasTime)
      throw new DatabaseError('bad_date', 'Range endpoints must use the same date kind')
    return { ...start, end: end.start }
  }
  let start = input
  if (!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(input)) {
    const parts = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(input)
    if (!parts || order === 'iso')
      throw new DatabaseError('bad_date', 'Choose the matching date order')
    const [, a, b, year] = parts
    start = `${year}-${(order === 'dmy' ? b : a).padStart(2, '0')}-${(order === 'dmy' ? a : b).padStart(2, '0')}`
  }
  return { start, hasTime: start.includes('T') }
}
export function parseImportCell(
  raw: string,
  property: DatabaseProperty,
  locale: ImportLocale,
): CellValue {
  if (raw.length > 10000) throw new DatabaseError('too_long', 'Cell exceeds 10000 characters')
  if (raw === '')
    return property.type === 'title' ||
      property.type === 'text' ||
      property.type === 'url' ||
      property.type === 'email'
      ? ''
      : null
  let value: CellValue
  switch (property.type) {
    case 'title':
      if (raw.length > 4096)
        throw new DatabaseError('too_long', 'Page title exceeds 4096 characters')
      value = raw
      break
    case 'text':
    case 'url':
    case 'email':
      value = raw
      break
    case 'number':
      value = parseImportNumber(raw, locale.decimal)
      break
    case 'checkbox': {
      const key = latinDigits(raw.trim()).toLowerCase()
      if (!['true', 'false', '1', '0', 'yes', 'no'].includes(key))
        throw new DatabaseError('bad_checkbox', 'Use true/false, yes/no or 1/0')
      value = ['true', '1', 'yes'].includes(key)
      break
    }
    case 'date':
      value = parseImportDate(raw, locale.dateOrder)
      break
    case 'select':
    case 'multi_select': {
      if (!property.config)
        throw new DatabaseError('property_config', 'Select property has no options configured')
      const labels = property.type === 'select' ? [raw] : raw.split('; ').filter(Boolean)
      value = labels.map((label) => {
        const matches = property.config.options?.filter((o) => o.label === label) ?? []
        if (matches.length !== 1)
          throw new DatabaseError('unknown_option_policy', 'Option must match one defined label')
        return matches[0].id
      })
      if (property.type === 'select') value = value[0]
      break
    }
    default:
      throw new DatabaseError('computed_property', 'Computed properties cannot be imported')
  }
  try {
    validateCell(property, value)
  } catch {
    throw new DatabaseError(
      property.type === 'date' ? 'bad_date' : 'invalid_value',
      'Value does not match this property',
    )
  }
  return value
}
