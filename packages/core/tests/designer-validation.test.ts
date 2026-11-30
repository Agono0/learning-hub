import { describe, expect, it } from 'vitest'
import type { SettingFieldSpec } from '../src/designer/forms'
import {
  crossFieldErrors,
  fieldError,
  mapServerErrors,
  saveBlockedReason,
  validateSettings,
} from '../src/designer/validation'

const schema: SettingFieldSpec[] = [
  { key: 'columns', type: 'number', label: 'form.columns', min: 1, max: 6, step: 1 },
  { key: 'rows.min', type: 'number', label: 'form.rows.min', min: 1, max: 12 },
  { key: 'rows.max', type: 'number', label: 'form.rows.max', min: 1, max: 12 },
  { key: 'when.start', type: 'date', label: 'form.when.start' },
  { key: 'when.end', type: 'date', label: 'form.when.end' },
  {
    key: 'density',
    type: 'enum',
    label: 'form.density',
    options: [{ value: 'calm', label: 'form.density.calm' }],
  },
]

describe('settings validation (DSG-602)', () => {
  it('names the field and a stable code for a value out of bounds', () => {
    const found = fieldError(schema[0], 9)
    expect(found).toEqual({
      path: 'columns',
      code: 'setting.bounds',
      messageKey: 'designer.validation.bounds',
      params: { min: 1, max: 6 },
    })
  })

  it('rejects a number off its step', () => {
    const found = fieldError({ key: 'gap', type: 'number', label: 'l', min: 0, step: 4 }, 6)
    expect(found?.code).toBe('setting.step')
    expect(found?.params).toEqual({ step: 4, min: 0 })
    expect(fieldError({ key: 'gap', type: 'number', label: 'l', min: 0, step: 4 }, 8)).toBeNull()
  })

  it('keeps the value the person typed out of the report', () => {
    const values = { columns: 99, density: 'calm' }
    const report = validateSettings(schema, values)
    expect(values.columns).toBe(99)
    expect(report.errors.every((found) => !('value' in found))).toBe(true)
  })

  it('attaches a reversed range to the second field and names the first', () => {
    const found = crossFieldErrors(schema, { 'rows.min': 8, 'rows.max': 4 })
    expect(found).toHaveLength(1)
    expect(found[0].path).toBe('rows.max')
    expect(found[0].code).toBe('setting.minAboveMax')
    expect(found[0].params).toMatchObject({ other: 'rows.min' })
  })

  it('treats a reversed date range as an error on the later field', () => {
    const found = crossFieldErrors(schema, { 'when.start': '2026-05-02', 'when.end': '2026-05-01' })
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ path: 'when.end', code: 'setting.dateRangeReversed' })
  })

  it('leaves a range in the right order alone', () => {
    expect(crossFieldErrors(schema, { 'rows.min': 2, 'rows.max': 6 })).toEqual([])
    expect(
      crossFieldErrors(schema, { 'when.start': '2026-05-01', 'when.end': '2026-05-02' }),
    ).toEqual([])
  })

  it('blocks the save with the first problem and a count', () => {
    const report = validateSettings(schema, {
      columns: 0,
      density: 'loud',
      'rows.min': 2,
      'rows.max': 6,
      'when.start': '2026-05-01',
      'when.end': '2026-05-02',
    })
    expect(report.blocked).toBe(true)
    expect(report.firstPath).toBe('columns')
    expect(saveBlockedReason(report)).toEqual({ key: 'designer.validation.saveBlocked', count: 2 })
    const clean = validateSettings(schema, {
      columns: 3,
      density: 'calm',
      'rows.min': 2,
      'rows.max': 6,
      'when.start': '2026-05-01',
      'when.end': '2026-05-02',
    })
    expect(clean.blocked).toBe(false)
    expect(saveBlockedReason(clean)).toBeNull()
  })

  it('maps a server error onto its field and keeps an unknown path as a summary', () => {
    const report = mapServerErrors(schema, [
      { path: 'columns', code: 'setting.bounds', message: 'Columns must be 1 to 6' },
      { path: 'gone.field', code: 'setting.server', message: 'Unknown setting' },
    ])
    expect(report.errors[0]).toMatchObject({ path: 'columns', code: 'setting.bounds' })
    expect(report.errors[0].params).toEqual({ message: 'Columns must be 1 to 6' })
    expect(report.unmatched).toHaveLength(1)
    expect(report.blocked).toBe(true)
    expect(saveBlockedReason(report)?.count).toBe(2)
  })

  it('gives every code a message key', () => {
    const codes = new Set<string>()
    for (const spec of schema) {
      const found = fieldError(spec, spec.type === 'number' ? -5 : 'nope')
      if (found) codes.add(found.messageKey)
    }
    expect([...codes].every((key) => key.startsWith('designer.validation.'))).toBe(true)
  })
})
