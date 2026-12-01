import { describe, expect, it } from 'vitest'
import {
  propertySpec,
  validateCell,
  validatePropertyConfig,
  cellText,
  dateCellText,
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
const fmtEn = (date: Date, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en', { ...options, calendar: 'gregory', timeZone: 'UTC' }).format(date)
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
  it('renders stored dates with the locale month names, not raw ISO', () => {
    const row = {
      title: 'when',
      values: { '00000000000000000000000001': { start: '2026-11-29', hasTime: false } },
    } as unknown as DatabaseRow
    expect(cellText(row, p('date'), 'en', 'latn', fmtEn)).toBe('Nov 29, 2026')
    // The locale picks the month names; the screen passes the app's own helper.
    expect(dateCellText({ start: '2026-11-29', hasTime: false }, 'ar', 'latn')).toMatch(
      /[\u0600-\u06FF]/,
    )
    // Digits follow the numeral preference when one is given.
    expect(dateCellText({ start: '2026-11-29', hasTime: false }, 'en', 'arab')).toMatch(/[٠-٩]/)
  })
  it('keeps the stored wall clock for timed values and ranges', () => {
    expect(
      dateCellText({ start: '2026-11-29', end: '2026-12-01', hasTime: false }, 'en', 'latn'),
    ).toBe('Nov 29, 2026 / Dec 1, 2026')
    // A zone names the clock the value is in; nothing shifts with the viewer.
    expect(
      dateCellText(
        { start: '2026-11-29T09:05:00+02:00', hasTime: true, tz: 'Africa/Cairo' },
        'en',
        'latn',
      ),
    ).toMatch(/Nov 29, 2026.*09:05/)
    // Without a zone the offset's own clock is the one that was stored.
    expect(
      dateCellText({ start: '2026-11-29T23:30:00+05:00', hasTime: true }, 'en', 'latn'),
    ).toMatch(/Nov 29, 2026.*11:30/)
  })
  it('leaves the stored text alone when a value cannot be read', () => {
    expect(dateCellText({ start: 'not-a-date', hasTime: false }, 'en', 'latn')).toBe('not-a-date')
    // Data paths keep the stored value: search, grouping and CSV call cellText without a formatter.
    const row = {
      title: 'when',
      values: { '00000000000000000000000001': { start: '2026-11-29', hasTime: false } },
    } as unknown as DatabaseRow
    expect(cellText(row, p('date'), 'en')).toBe('2026-11-29')
    expect(cellText(row, p('date'), 'en', 'latn', () => 'FMT')).toBe('FMT')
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
