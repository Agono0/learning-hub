import { describe, expect, it } from 'vitest'
import {
  AUTO_NUMBER_LIMITS,
  addProperty,
  addRow,
  cellText,
  createDatabase,
  formatAutoNumber,
  isIdProperty,
  nextAutoNumber,
  operatorsFor,
  parseAutoNumber,
  propertySpec,
  setCell,
  validateAutoNumberConfig,
  validateAutoNumberValue,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tickets',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, {
    id: id(6),
    name: 'Key',
    type: 'unique_id',
    config: { prefix: 'TASK', digits: 4 },
  })
  s = addProperty(s, { id: id(7), name: 'No', type: 'auto_number', config: { digits: 3 } })
  s = addRow(s, { id: id(20), pageId: id(30), title: 'First ticket' }, 9)
  s = setCell(s, id(20), id(6), 42, 10)
  s = setCell(s, id(20), id(7), 7, 11)
  return s
}

describe('id properties', () => {
  it('formats the stored number with the prefix and width', () => {
    expect(formatAutoNumber(42, { prefix: 'TASK', digits: 4 })).toBe('TASK-0042')
    expect(formatAutoNumber(7, { digits: 3 })).toBe('007')
    expect(formatAutoNumber(1234)).toBe('1234')
    expect(formatAutoNumber(123456, { digits: 3 })).toBe('123456')
  })

  it('re-labels existing rows when the prefix changes, because only the number is stored', () => {
    const s = seed()
    const property = s.properties.find((p) => p.id === id(6))!
    const row = s.rows.find((r) => r.id === id(20))!
    expect(cellText(row, property)).toBe('TASK-0042')
    const renamed = { ...property, config: { ...property.config, prefix: 'BUG' } }
    expect(cellText(row, renamed)).toBe('BUG-0042')
    expect(row.values[id(6)]).toBe(42)
  })

  it('keeps the numeric part when parsing a stored cell', () => {
    expect(parseAutoNumber(42)).toBe(42)
    expect(parseAutoNumber('TASK-0042')).toBeNull()
    expect(parseAutoNumber(null)).toBeNull()
  })

  it('validates the config bounds and the stored value', () => {
    expect(() => validateAutoNumberConfig({ prefix: 'TASK', digits: 4 })).not.toThrow()
    expect(() =>
      validateAutoNumberConfig({ prefix: 'x'.repeat(AUTO_NUMBER_LIMITS.prefixChars + 1) }),
    ).toThrow()
    expect(() => validateAutoNumberConfig({ digits: AUTO_NUMBER_LIMITS.minDigits - 1 })).toThrow()
    expect(() => validateAutoNumberConfig({ digits: AUTO_NUMBER_LIMITS.maxDigits + 1 })).toThrow()
    expect(() => validateAutoNumberConfig({ digits: 4.5 })).toThrow()
    expect(() => validateAutoNumberValue(1)).not.toThrow()
    expect(() => validateAutoNumberValue(-1)).toThrow()
    expect(() => validateAutoNumberValue('TASK-0042')).toThrow()
  })

  it('never reuses a number and never wraps the counter', () => {
    expect(nextAutoNumber(0)).toBe(1)
    expect(nextAutoNumber(41)).toBe(42)
    expect(() => nextAutoNumber(-1)).toThrow()
    expect(() => nextAutoNumber(Number.MAX_SAFE_INTEGER)).toThrow()
  })

  it('registers both types as read-only stored values with their operator families', () => {
    expect(isIdProperty('unique_id')).toBe(true)
    expect(isIdProperty('auto_number')).toBe(true)
    expect(isIdProperty('number')).toBe(false)
    expect(propertySpec('unique_id').computed).toBe(false)
    expect(propertySpec('unique_id').readOnly).toBe(true)
    expect(propertySpec('auto_number').readOnly).toBe(true)
    expect(operatorsFor('unique_id')).toContain('text.contains')
    expect(operatorsFor('auto_number')).toContain('number.gt')
  })
})
