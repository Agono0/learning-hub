/**
 * Settings validation and error display (DSG-602).
 *
 * A value that does not fit its field is reported at that field with a stable code, a message key
 * and the values the sentence needs, so the panel can say one short fix and tests can match the
 * code rather than the wording. Cross field rules attach their error to the second field and name
 * the first. A save with any error is blocked and carries the count; the caller moves focus to the
 * first problem. Nothing here touches the value the person typed.
 */
import { validateSetting, type SettingFieldSpec } from './forms'

export type SettingErrorCode =
  | 'setting.type'
  | 'setting.choice'
  | 'setting.number'
  | 'setting.bounds'
  | 'setting.step'
  | 'setting.date'
  | 'setting.token'
  | 'setting.minAboveMax'
  | 'setting.dateRangeReversed'
  | 'setting.server'

export interface SettingError {
  /** The field's key, or the path the server sent back. */
  path: string
  /** Stable, matched by tests and support (rule 7). */
  code: SettingErrorCode
  /** String table key; the sentence itself is translated where it is read (rule 6). */
  messageKey: string
  params?: Record<string, string | number>
}

/** The pairs cross field rules read, by the suffix each half carries (rule 2). */
const CROSS_FIELD_PAIRS: readonly [readonly string[], readonly string[]][] = [
  [
    ['min', 'minimum', 'low'],
    ['max', 'maximum', 'high'],
  ],
  [
    ['start', 'from'],
    ['end', 'to'],
  ],
]

function splitKey(key: string): { stem: string; half: string } {
  const match = /^(.*?)[._-]?([A-Za-z]+)$/.exec(key)
  const last = match ? match[2].toLowerCase() : key.toLowerCase()
  const base = match ? match[1] : ''
  return { stem: base.toLowerCase(), half: last }
}

function reasonCode(reason: string): SettingErrorCode {
  switch (reason) {
    case 'choice':
      return 'setting.choice'
    case 'number':
      return 'setting.number'
    case 'bounds':
      return 'setting.bounds'
    case 'date':
      return 'setting.date'
    case 'token':
      return 'setting.token'
    default:
      return 'setting.type'
  }
}

const MESSAGE_KEYS: Record<SettingErrorCode, string> = {
  'setting.type': 'designer.validation.type',
  'setting.choice': 'designer.validation.choice',
  'setting.number': 'designer.validation.number',
  'setting.bounds': 'designer.validation.bounds',
  'setting.step': 'designer.validation.step',
  'setting.date': 'designer.validation.date',
  'setting.token': 'designer.validation.token',
  'setting.minAboveMax': 'designer.validation.minAboveMax',
  'setting.dateRangeReversed': 'designer.validation.dateRangeReversed',
  'setting.server': 'designer.validation.server',
}

function error(
  path: string,
  code: SettingErrorCode,
  params?: Record<string, string | number>,
): SettingError {
  return { path, code, messageKey: MESSAGE_KEYS[code], ...(params ? { params } : {}) }
}

/** One field on its own: type, choice, bounds and step (rules 1, 5 and 6). */
export function fieldError(spec: SettingFieldSpec, value: unknown): SettingError | null {
  const check = validateSetting(spec, value)
  if (!check.ok) return error(spec.key, reasonCode(check.reason), boundsParams(spec))
  if (spec.type === 'number' && typeof value === 'number' && spec.step && spec.step > 0) {
    const base = spec.min ?? 0
    const off = Math.abs((value - base) % spec.step)
    if (off > 1e-9 && Math.abs(off - spec.step) > 1e-9)
      return error(spec.key, 'setting.step', { step: spec.step, ...boundsParams(spec) })
  }
  return null
}

function boundsParams(spec: SettingFieldSpec): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  if (spec.min !== undefined) params.min = spec.min
  if (spec.max !== undefined) params.max = spec.max
  return params
}

/** Rule 2: the second field carries the error and names the first. */
export function crossFieldErrors(
  schema: readonly SettingFieldSpec[],
  values: Record<string, unknown>,
): SettingError[] {
  const out: SettingError[] = []
  for (const [lowHalves, highHalves] of CROSS_FIELD_PAIRS) {
    for (const spec of schema) {
      const low = splitKey(spec.key)
      if (!lowHalves.includes(low.half)) continue
      const high = schema.find((other) => {
        const candidate = splitKey(other.key)
        return candidate.stem === low.stem && highHalves.includes(candidate.half)
      })
      if (!high) continue
      const lowValue = values[spec.key]
      const highValue = values[high.key]
      const isDate = spec.type === 'date' && high.type === 'date'
      if (isDate) {
        if (
          typeof lowValue === 'string' &&
          typeof highValue === 'string' &&
          lowValue.length > 0 &&
          highValue.length > 0 &&
          highValue < lowValue
        )
          out.push(error(high.key, 'setting.dateRangeReversed', { other: spec.key }))
        continue
      }
      if (typeof lowValue === 'number' && typeof highValue === 'number' && highValue < lowValue)
        out.push(error(high.key, 'setting.minAboveMax', { other: spec.key, min: lowValue }))
    }
  }
  return out
}

export interface SettingsReport {
  errors: SettingError[]
  /** Rule 3: the save is blocked while anything is wrong. */
  blocked: boolean
  /** The field the caller focuses when a save is refused. */
  firstPath: string | null
  /** Rule 4: server paths that matched no field. */
  unmatched: SettingError[]
}

export function validateSettings(
  schema: readonly SettingFieldSpec[],
  values: Record<string, unknown>,
): SettingsReport {
  const errors: SettingError[] = []
  for (const spec of schema) {
    // A field nobody has set yet is not wrong; it simply has no value.
    if (values[spec.key] === undefined) continue
    const found = fieldError(spec, values[spec.key])
    if (found) errors.push(found)
  }
  for (const found of crossFieldErrors(schema, values))
    if (!errors.some((existing) => existing.path === found.path)) errors.push(found)
  return { errors, blocked: errors.length > 0, firstPath: errors[0]?.path ?? null, unmatched: [] }
}

/** Rule 4: a server's `{ path, code, message }` list lands on the field it names. */
export function mapServerErrors(
  schema: readonly SettingFieldSpec[],
  raw: readonly { path?: string; code?: string; message?: string }[],
): SettingsReport {
  const errors: SettingError[] = []
  const unmatched: SettingError[] = []
  for (const item of raw) {
    const path = item.path ?? ''
    const spec = schema.find((candidate) => candidate.key === path)
    const code = (item.code as SettingErrorCode | undefined) ?? 'setting.server'
    const mapped: SettingError = {
      path,
      code,
      messageKey: MESSAGE_KEYS[code] ?? MESSAGE_KEYS['setting.server'],
      ...(item.message ? { params: { message: item.message } } : {}),
    }
    if (spec) errors.push(mapped)
    else unmatched.push(mapped)
  }
  return {
    errors,
    blocked: errors.length > 0 || unmatched.length > 0,
    firstPath: errors[0]?.path ?? null,
    unmatched,
  }
}

/** Rule 3: the reason a disabled save carries, with the count of problems. */
export function saveBlockedReason(report: SettingsReport): { key: string; count: number } | null {
  if (!report.blocked) return null
  return {
    key: 'designer.validation.saveBlocked',
    count: report.errors.length + report.unmatched.length,
  }
}
