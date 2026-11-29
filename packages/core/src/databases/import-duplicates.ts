import type { CellValue, DatabaseProperty } from './types'

/** Strict, type-aware keys. Arabic letter variants remain distinct. */
export function importDuplicateKey(value: CellValue, property: DatabaseProperty): string | null {
  if (value === null || value === '' || (Array.isArray(value) && !value.length)) return null
  if (property.type === 'text' || property.type === 'title')
    return `s:${String(value).trim().normalize('NFC').toLowerCase()}`
  if (typeof value === 'object' && !Array.isArray(value))
    return `d:${value.hasTime ? Date.parse(value.start) : value.start}:${value.end ? (value.hasTime ? Date.parse(value.end) : value.end) : ''}`
  if (Array.isArray(value)) return `a:${JSON.stringify([...value].sort())}`
  return `${typeof value}:${String(value)}`
}
