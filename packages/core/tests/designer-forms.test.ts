import { describe, expect, it } from 'vitest'
import {
  SETTING_CONTROLS,
  SETTING_FIELD_TYPES,
  SettingSchemaError,
  isChangedFromDefault,
  resetValue,
  settingGroups,
  validateSetting,
  type SettingFieldSpec,
} from '../src/designer/forms'

const schema: SettingFieldSpec[] = [
  { key: 'title', type: 'string', label: 'form.title', default: '' },
  { key: 'columns', type: 'number', label: 'form.columns', default: 3, min: 1, max: 6 },
  {
    key: 'density',
    type: 'enum',
    label: 'form.density',
    default: 'calm',
    options: [
      { value: 'calm', label: 'form.density.calm' },
      { value: 'tight', label: 'form.density.tight' },
    ],
  },
  { key: 'tint', type: 'color', label: 'form.tint', section: 'Look', default: 'accent' },
  { key: 'shadow', type: 'boolean', label: 'form.shadow', section: 'Look', default: false },
  { key: 'due', type: 'date', label: 'form.due', section: 'When', default: '2026-01-01' },
  { key: 'seed', type: 'string', label: 'form.seed', advanced: true, default: '' },
]

describe('a settings panel from a schema (DSG-600)', () => {
  it('draws the control the field type asks for', () => {
    for (const type of SETTING_FIELD_TYPES) expect(SETTING_CONTROLS[type]).toBeTruthy()
    expect(SETTING_CONTROLS.boolean).toBe('switch')
    expect(SETTING_CONTROLS.enum).toBe('select')
    expect(SETTING_CONTROLS.number).toBe('stepper')
    expect(SETTING_CONTROLS.string).toBe('text')
    expect(SETTING_CONTROLS.color).toBe('token')
    expect(SETTING_CONTROLS.date).toBe('date')
    const rows = settingGroups(schema).flatMap((group) => group.fields)
    expect(rows.map((row) => row.control)).toEqual([
      'text',
      'stepper',
      'select',
      'token',
      'switch',
      'date',
      'text',
    ])
  })

  it('keeps declaration order and groups by section', () => {
    const groups = settingGroups(schema)
    expect(groups.map((group) => group.section)).toEqual([null, 'Look', 'When', null])
    expect(groups[1].fields.map((row) => row.spec.key)).toEqual(['tint', 'shadow'])
  })

  it('puts advanced fields in one closed group at the end', () => {
    const groups = settingGroups(schema)
    const advanced = groups[groups.length - 1]
    expect(advanced.advanced).toBe(true)
    expect(advanced.collapsed).toBe(true)
    expect(advanced.fields.map((row) => row.spec.key)).toEqual(['seed'])
    expect(groups.filter((group) => !group.advanced).every((group) => !group.collapsed)).toBe(true)
  })

  it('fails registration with the field name for a type it cannot draw', () => {
    const bad = [{ key: 'chart', type: 'graph', label: 'form.chart' }] as SettingFieldSpec[]
    expect(() => settingGroups(bad)).toThrow(SettingSchemaError)
    try {
      settingGroups(bad)
    } catch (error) {
      expect((error as SettingSchemaError).field).toBe('chart')
      expect((error as Error).message).toContain('chart')
    }
  })

  it('carries the bounds into the control and into the save', () => {
    const columns = schema[1]
    const groups = settingGroups([columns])
    expect(groups[0].fields[0].min).toBe(1)
    expect(groups[0].fields[0].max).toBe(6)
    expect(validateSetting(columns, 4)).toEqual({ ok: true, value: 4 })
    expect(validateSetting(columns, 7)).toEqual({ ok: false, reason: 'bounds' })
    expect(validateSetting(columns, 0)).toEqual({ ok: false, reason: 'bounds' })
    expect(validateSetting(columns, '3')).toEqual({ ok: false, reason: 'number' })
  })

  it('refuses a choice the field does not offer, and a date that is not one', () => {
    expect(validateSetting(schema[2], 'tight')).toEqual({ ok: true, value: 'tight' })
    expect(validateSetting(schema[2], 'huge')).toEqual({ ok: false, reason: 'choice' })
    expect(validateSetting(schema[5], '2026-01-01')).toEqual({ ok: true, value: '2026-01-01' })
    expect(validateSetting(schema[5], '1 January')).toEqual({ ok: false, reason: 'date' })
    expect(validateSetting(schema[3], 'accent')).toEqual({ ok: true, value: 'accent' })
    expect(validateSetting(schema[3], '#fff')).toEqual({ ok: false, reason: 'token' })
  })

  it('offers reset only once a field has left its default', () => {
    expect(isChangedFromDefault(schema[1], 3)).toBe(false)
    expect(isChangedFromDefault(schema[1], 5)).toBe(true)
    expect(resetValue(schema[1])).toBe(3)
    expect(isChangedFromDefault({ key: 'free', type: 'string', label: 'form.free' }, 'x')).toBe(
      false,
    )
  })
})
