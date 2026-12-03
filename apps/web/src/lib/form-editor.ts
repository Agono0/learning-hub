/**
 * Pure helpers for the field editor and the response inbox (FFM-002,
 * FFM-004, FRS-002): which properties can still be added, how a field's rules
 * map to inputs and back, how to reorder, and how an answer reads in the
 * inbox. No React, no fetch.
 */
import {
  WRITABLE_PROPERTY_TYPES,
  canPrefill,
  fieldHealth,
  prefillQuery,
} from '@learning-hub/core/forms'

export interface SnapshotProperty {
  id: string
  name: string
  type: string
  config?: { options?: { id: string; label: string }[] }
  deletedAt: number | null
}

export interface EditorField {
  id: string
  propertyId: string
  propertyType: string
  label: string
  help: string
  required: boolean
  readOnly: boolean
  rules: Record<string, unknown>
}

/** Properties the picker offers: writable, not deleted, not already on the
 * form (one field per property keeps answers unambiguous). */
export function availableProperties(
  properties: SnapshotProperty[],
  fields: Pick<EditorField, 'propertyId'>[],
): SnapshotProperty[] {
  const used = new Set(fields.map((f) => f.propertyId))
  return properties.filter(
    (p) =>
      p.deletedAt === null &&
      !used.has(p.id) &&
      (WRITABLE_PROPERTY_TYPES as readonly string[]).includes(p.type),
  )
}

/** The new id order after moving one field a step. Out of range or unknown
 * ids return the list unchanged. */
export function moveId(ids: string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id)
  const to = from + step
  if (from === -1 || to < 0 || to >= ids.length) return ids
  const next = [...ids]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

/** The text inputs the editor shows for a type's rules. Empty string means
 * "no limit". */
export interface RuleInputs {
  maxChars: string
  min: string
  max: string
  maxOptions: string
  /** RSF-001: a number field with a scale is a rating. */
  scale: string
  shape: string
  lowLabel: string
  highLabel: string
}

export const EMPTY_RULE_INPUTS: RuleInputs = {
  maxChars: '',
  min: '',
  max: '',
  maxOptions: '',
  scale: '',
  shape: '',
  lowLabel: '',
  highLabel: '',
}

export function inputsFromRules(rules: Record<string, unknown>): RuleInputs {
  const text = (v: unknown) => (typeof v === 'number' ? String(v) : '')
  return {
    maxChars: text(rules.maxChars),
    min: text(rules.min),
    max: text(rules.max),
    maxOptions: text(rules.maxOptions),
    scale: text(rules.scale),
    shape: typeof rules.shape === 'string' ? rules.shape : '',
    lowLabel: typeof rules.lowLabel === 'string' ? rules.lowLabel : '',
    highLabel: typeof rules.highLabel === 'string' ? rules.highLabel : '',
  }
}

/** Rules to save: the type's own keys from the inputs, and every other key
 * (a visibility condition, for example) carried over untouched. Returns an
 * error sentence when an input is not a number. */
export function rulesFromInputs(
  type: string,
  inputs: RuleInputs,
  existing: Record<string, unknown>,
): { rules: Record<string, unknown> } | { error: string } {
  const keysByType: Record<string, (keyof RuleInputs)[]> = {
    title: ['maxChars'],
    text: ['maxChars'],
    number: ['min', 'max'],
    multi_select: ['maxOptions'],
  }
  const keys = keysByType[type] ?? []
  const rules: Record<string, unknown> = { ...existing }
  for (const k of ['maxChars', 'min', 'max', 'maxOptions']) delete rules[k]
  // RSF-001: the rating shape rides a number field. An empty scale turns the
  // rating off and takes its other keys with it, so a leftover shape can never
  // outlive the scale it belonged to.
  if (type === 'number') {
    delete rules.scale
    delete rules.shape
    delete rules.lowLabel
    delete rules.highLabel
    const scaleRaw = inputs.scale.trim()
    if (scaleRaw !== '') {
      const scale = Number(scaleRaw)
      if (!Number.isInteger(scale) || scale < 3 || scale > 10)
        return { error: 'A rating scale is 3 to 10 whole points' }
      rules.scale = scale
      if (inputs.shape.trim() !== '') rules.shape = inputs.shape.trim()
      if (inputs.lowLabel.trim() !== '') rules.lowLabel = inputs.lowLabel.trim()
      if (inputs.highLabel.trim() !== '') rules.highLabel = inputs.highLabel.trim()
    }
  }
  for (const k of keys) {
    const raw = inputs[k].trim()
    if (raw === '') continue
    const n = Number(raw)
    if (!Number.isFinite(n)) return { error: `${k} must be a number` }
    if ((k === 'maxChars' || k === 'maxOptions') && (!Number.isInteger(n) || n < 1))
      return { error: `${k} must be a whole number of at least 1` }
    rules[k] = n
  }
  if (typeof rules.min === 'number' && typeof rules.max === 'number' && rules.min > rules.max)
    return { error: 'The smallest value cannot be above the largest' }
  return { rules }
}

/**
 * The address of one response (RLK-001 rule 1): the form and the response id,
 * and nothing that grants anything. The workspace re-checks access when the
 * link is opened, so a link pasted in a chat leaks nothing to someone without
 * the role (rule 2).
 */
export function responseLink(formId: string, responseId: string): string {
  const query = new URLSearchParams({ form: formId, tab: 'responses', response: responseId })
  return `/forms?${query.toString()}`
}

/** The response id a link asks for, or null when the address names none. */
export function linkedResponseId(search: string): string | null {
  const value = new URLSearchParams(search).get('response')
  return value && value.trim() !== '' ? value.trim() : null
}

/** A short health sentence for a field row, or null when it is fine. */
export function healthNote(
  field: Pick<EditorField, 'propertyId' | 'propertyType'>,
  properties: SnapshotProperty[],
): string | null {
  // The stored type is a plain string here; core types it as the writable union.
  const h = fieldHealth(field as Parameters<typeof fieldHealth>[0], properties)
  if (h === 'ok') return null
  return h === 'broken'
    ? 'The database property is gone. Remove this field or restore the property.'
    : 'The database property changed type. Remove this field and add it again.'
}

/** One answer as text for the inbox. Choice ids become labels; unknown ids
 * stay as they are so nothing is hidden; booleans read Yes or No. */
export function displayValue(
  field: Pick<EditorField, 'propertyType' | 'propertyId'>,
  value: unknown,
  properties: SnapshotProperty[],
): string {
  if (value === undefined || value === null || value === '') return ''
  const options = properties.find((p) => p.id === field.propertyId)?.config?.options ?? []
  const label = (id: unknown) => options.find((o) => o.id === id)?.label ?? String(id)
  if (field.propertyType === 'checkbox') return value === true ? 'Yes' : 'No'
  // RSF-001 rule 4: a rating answer carries its own scale, and the inbox shows
  // both so an answer sent on an older scale is never read as the new one.
  if (typeof value === 'object' && value !== null && 'rating' in value && 'scale' in value) {
    const answer = value as { rating: number; scale: number }
    return `${answer.rating} / ${answer.scale}`
  }
  if (field.propertyType === 'select') return label(value)
  if (field.propertyType === 'multi_select' && Array.isArray(value))
    return value.map(label).join(', ')
  return String(value)
}

/**
 * FPF-001 rule 1: the rules a field saves with its link switch. Turning it off
 * removes the key, so a field that is not allow-listed carries no prefill rule
 * at all. The caller decides whether the switch may be on (a read-only or
 * unsupported field never is).
 */
export function withPrefill(rules: Record<string, unknown>, on: boolean): Record<string, unknown> {
  const next = { ...rules }
  if (on) next.prefill = true
  else delete next.prefill
  return next
}

/** One field a link can fill, with the choices a link may name. */
export interface LinkChoice {
  fieldId: string
  label: string
  propertyType: string
  /** Choice fields only: the option ids a link may name and their labels. */
  options: { id: string; label: string }[]
}

/**
 * The fields the link builder offers: allow-listed, of a type a link can fill
 * and not read-only, in form order. Options come from the database property,
 * so the builder only ever names option ids the form accepts.
 */
export function linkChoices(fields: EditorField[], properties: SnapshotProperty[]): LinkChoice[] {
  return fields
    .filter((f) => f.rules.prefill === true && canPrefill(f))
    .map((f) => ({
      fieldId: f.id,
      label: f.label,
      propertyType: f.propertyType,
      options:
        properties
          .find((p) => p.id === f.propertyId)
          ?.config?.options?.map((o) => ({
            id: o.id,
            label: o.label,
          })) ?? [],
    }))
}

/**
 * The shareable address for a published form with its answers filled in. The
 * base is the public link (already carries `?l=`), and each non-empty value
 * adds one `prefill.<field id>` pair (FPF-001 rule 2). Empty values are left
 * out, so the person sees that field empty.
 */
export function buildPrefillLink(base: string, values: Record<string, string>): string {
  const query = prefillQuery(values)
  return query === '' ? base : `${base}&${query}`
}
