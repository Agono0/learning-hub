import { expect, it } from 'vitest'
import { parseImportNumber, parseImportDate, parseImportCell } from '../src/databases/import-parse'
import type { DatabaseProperty } from '../src/databases/types'
const property = (type: DatabaseProperty['type']): DatabaseProperty => ({
  id: '',
  name: '',
  type,
  config: {},
  position: '',
  deletedAt: null,
})
it('parses explicit decimal styles and Arabic digits without guessing separators', () => {
  expect(parseImportNumber('١٬٢٣٤٫٥٦', '.')).toBe(1234.56)
  expect(parseImportNumber('1.234,56', ',')).toBe(1234.56)
  expect(parseImportNumber('-0', '.')).toBe(-0)
  for (const bad of ['1,23', '1e3', 'Infinity', '12px', ''])
    expect(() => parseImportNumber(bad, '.')).toThrow()
})
it('requires explicit date order and validates calendar days/ranges', () => {
  expect(parseImportDate('٠١/٠٢/٢٠٢٦', 'dmy')).toEqual({ start: '2026-02-01', hasTime: false })
  expect(parseImportDate('01/02/2026', 'mdy')).toEqual({ start: '2026-01-02', hasTime: false })
  expect(() => parseImportDate('01/02/2026', 'iso')).toThrow()
  expect(() =>
    parseImportCell('2026-02-30', property('date'), { decimal: '.', dateOrder: 'iso' }),
  ).toThrow()
  expect(() =>
    parseImportCell('2026-03-02 / 2026-03-01', property('date'), {
      decimal: '.',
      dateOrder: 'iso',
    }),
  ).toThrow()
  expect(parseImportCell('', property('number'), { decimal: '.', dateOrder: 'iso' })).toBeNull()
})
it('refuses computed fields and invalid booleans/options', () => {
  const locale = { decimal: '.', dateOrder: 'iso' } as const
  expect(() => parseImportCell('y', property('checkbox'), locale)).toThrow()
  expect(() => parseImportCell('2026-01-01', property('created_time'), locale)).toThrow()
  expect(() => parseImportCell('Missing', property('select'), locale)).toThrow()
})
