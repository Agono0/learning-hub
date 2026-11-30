import { describe, expect, it } from 'vitest'
import {
  propertySpec,
  validateCell,
  validatePropertyConfig,
  cellText,
  type DatabaseProperty,
  type DatabaseRow,
} from '../src/databases/index'
const p = (
  type: DatabaseProperty['type'],
  config: DatabaseProperty['config'] = {},
): DatabaseProperty => ({
  id: '00000000000000000000000001',
  name: 'Value',
  type,
  config,
  position: 'V',
  deletedAt: null,
})
const options = [
  { id: 'a', label: 'أحمد', color: 'blue' },
  { id: 'b', label: 'Study', color: 'red' },
]
describe('database property registry', () => {
  it.each([
    'title',
    'text',
    'number',
    'select',
    'multi_select',
    'date',
    'checkbox',
    'created_time',
    'edited_time',
  ] as const)('provides a fixed spec for %s', (type) => {
    expect(propertySpec(type).type).toBe(type)
    expect(propertySpec(type).operators.length).toBeGreaterThan(0)
  })
  it('does not expose mutable operator lists', () => {
    const s = propertySpec('text')
    ;(s.operators as string[]).push('bad')
    expect(propertySpec('text').operators).not.toContain('bad')
  })
  it('rejects unknown property types and incompatible config', () => {
    expect(() => propertySpec('script' as never)).toThrow('Unknown')
    expect(() => validatePropertyConfig('text', { options })).toThrow('Config')
    expect(() => validatePropertyConfig('number', { format: 'currency' })).toThrow('requires')
    expect(() => validatePropertyConfig('number', { decimals: 21 })).toThrow('Decimals')
  })
  it('validates Unicode text by bytes, not code units', () => {
    validateCell(p('text'), 'العربية')
    expect(() => validateCell(p('text'), 'ع'.repeat(50001))).toThrow('100 KB')
    expect(() => validateCell(p('title'), null)).toThrow('null')
  })
  it.each([Infinity, NaN, -Infinity, '1', {}])('refuses invalid numeric value %s', (value) => {
    expect(() => validateCell(p('number'), value)).toThrow('finite')
  })
  it('keeps option ids stable and rejects duplicate or missing option values', () => {
    validatePropertyConfig('select', { options })
    validateCell(p('select', { options }), 'a')
    expect(() => validateCell(p('select', { options }), 'label')).toThrow('defined')
    expect(() => validateCell(p('multi_select', { options }), ['a', 'a'])).toThrow('unique')
    expect(() => validatePropertyConfig('select', { options: [options[0], options[0]] })).toThrow(
      'duplicate',
    )
  })
  it('checks calendar days, ranges, timezone and timed offsets', () => {
    validateCell(p('date'), { start: '2026-11-29', hasTime: false })
    validateCell(p('date'), {
      start: '2026-11-29T09:00:00+02:00',
      hasTime: true,
      tz: 'Africa/Cairo',
    })
    for (const value of [
      { start: '2026-02-30', hasTime: false },
      { start: '2026-11-29T24:00:00Z', hasTime: true },
      { start: '2026-11-29', end: '2026-11-28', hasTime: false },
      { start: '2026-11-29T09:00:00', hasTime: true },
      { start: '2026-11-29', hasTime: false, tz: 'invalid' },
    ])
      expect(() => validateCell(p('date'), value)).toThrow()
  })
  it('formats stored percent and option labels without changing values', () => {
    const row = {
      title: 'عنوان',
      values: { '00000000000000000000000001': 0.85 },
    } as unknown as DatabaseRow
    expect(cellText(row, p('number', { format: 'percent' }), 'en')).toBe('85%')
    row.values['00000000000000000000000001'] = 'a'
    expect(cellText(row, p('select', { options }), 'ar')).toBe('أحمد')
  })
  it('applies the numeral preference to cell numbers when one is given', () => {
    const row = {
      title: 'count',
      values: { '00000000000000000000000001': 85 },
    } as unknown as DatabaseRow
    expect(cellText(row, p('number'), 'en')).toBe('85')
    expect(cellText(row, p('number'), 'en', 'latn')).toBe('85')
    expect(cellText(row, p('number'), 'en', 'arab')).toBe('٨٥')
  })
})
