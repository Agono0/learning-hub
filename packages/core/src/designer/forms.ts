/**
 * A widget's settings panel, generated from the schema the widget declares (DSG-600..DSG-603).
 *
 * One row per field, in the order the widget declares them, with the control chosen from the
 * field's own type. A field that names a section sits under that heading, and a field marked
 * advanced goes to one closed group at the end. A type the designer cannot draw fails
 * registration with the field's name instead of quietly becoming a text box.
 */

export const SETTING_FIELD_TYPES = ['boolean', 'enum', 'number', 'string', 'color', 'date'] as const
export type SettingFieldType = (typeof SETTING_FIELD_TYPES)[number]

export type SettingControl = 'switch' | 'select' | 'stepper' | 'text' | 'token' | 'date'

/** Rule 1: the control each field type draws. */
export const SETTING_CONTROLS: Record<SettingFieldType, SettingControl> = {
  boolean: 'switch',
  enum: 'select',
  number: 'stepper',
  string: 'text',
  color: 'token',
  date: 'date',
}

export interface SettingOption {
  value: string
  /** String table key, with an Arabic entry beside it. */
  label: string
}

export interface SettingFieldSpec {
  key: string
  type: string
  /** String table key for the row's label. */
  label: string
  /** String table key for the inline help, read through a question mark. */
  help?: string
  section?: string
  advanced?: boolean
  default?: unknown
  min?: number
  max?: number
  step?: number
  options?: readonly SettingOption[]
}

/** A schema the designer cannot draw, named by the field that caused it. */
export class SettingSchemaError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message)
    this.name = 'SettingSchemaError'
  }
}

export interface SettingField {
  spec: SettingFieldSpec
  type: SettingFieldType
  control: SettingControl
  advanced: boolean
  section: string | null
  /** Bounds the control and the save both use (rule 5). */
  min?: number
  max?: number
  step?: number
}

export interface SettingGroup {
  section: string | null
  advanced: boolean
  /** The advanced group starts closed (rule 4). */
  collapsed: boolean
  fields: SettingField[]
}

function field(spec: SettingFieldSpec): SettingField {
  const type = SETTING_FIELD_TYPES.find((candidate) => candidate === spec.type)
  if (!type) throw new SettingSchemaError(spec.key, `the field ${spec.key} has type ${spec.type}`)
  return {
    spec,
    type,
    control: SETTING_CONTROLS[type],
    advanced: spec.advanced === true,
    section: spec.section ?? null,
    min: spec.min,
    max: spec.max,
    step: spec.step,
  }
}

/**
 * The panel's rows (rules 2 and 4): plain fields in declaration order, grouped by section as the
 * sections first appear, then one advanced group holding every advanced field, closed.
 */
export function settingGroups(schema: readonly SettingFieldSpec[]): SettingGroup[] {
  const groups: SettingGroup[] = []
  const advanced: SettingField[] = []
  for (const spec of schema) {
    const row = field(spec)
    if (row.advanced) {
      advanced.push(row)
      continue
    }
    const last = groups[groups.length - 1]
    if (last && last.section === row.section) last.fields.push(row)
    else groups.push({ section: row.section, advanced: false, collapsed: false, fields: [row] })
  }
  if (advanced.length > 0)
    groups.push({ section: null, advanced: true, collapsed: true, fields: advanced })
  return groups
}

export type SettingCheck =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'type' | 'choice' | 'number' | 'bounds' | 'date' | 'token' }

/** Bounds are checked on save as well as in the control (rule 5). */
export function validateSetting(spec: SettingFieldSpec, value: unknown): SettingCheck {
  switch (spec.type) {
    case 'boolean':
      return typeof value === 'boolean' ? { ok: true, value } : { ok: false, reason: 'type' }
    case 'enum':
      return (spec.options ?? []).some((option) => option.value === value)
        ? { ok: true, value }
        : { ok: false, reason: 'choice' }
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value))
        return { ok: false, reason: 'number' }
      if (spec.min !== undefined && value < spec.min) return { ok: false, reason: 'bounds' }
      if (spec.max !== undefined && value > spec.max) return { ok: false, reason: 'bounds' }
      return { ok: true, value }
    }
    case 'string':
      return typeof value === 'string' ? { ok: true, value } : { ok: false, reason: 'type' }
    case 'color':
      return typeof value === 'string' && /^[a-z0-9-]+$/i.test(value)
        ? { ok: true, value }
        : { ok: false, reason: 'token' }
    case 'date':
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? { ok: true, value }
        : { ok: false, reason: 'date' }
    default:
      throw new SettingSchemaError(spec.key, `the field ${spec.key} has type ${spec.type}`)
  }
}

/** Rule 6: the reset arrow shows only once a field has left its default. */
export function isChangedFromDefault(spec: SettingFieldSpec, value: unknown): boolean {
  if (spec.default === undefined) return false
  return value !== spec.default
}

export function resetValue(spec: SettingFieldSpec): unknown {
  return spec.default
}
