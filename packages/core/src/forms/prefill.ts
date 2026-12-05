/**
 * Prefilling a form from a link (FPF-001, FPF-002, FPF-003, spec 14.15).
 *
 * A published form can open with some answers already filled from the URL.
 * The URL key is the field's own stable id under the `prefill.` prefix (FPF-001
 * rule 2), so a label in any language never appears in a link and renaming a
 * label leaves the link working. Only fields the owner allow-listed
 * (`rules.prefill`, rule 1) are filled; a parameter for any other field is
 * ignored and the field renders empty (rules 3 and 5). A value that fails the
 * field's own validation is not applied (rule 4), a field hidden by a
 * visibility rule is never filled (rule 6), and a read-only field takes no
 * input at all.
 *
 * The response keeps marks only: which allow-listed fields were prefilled and
 * whether the person changed them before sending (FPF-002 rules 3 and 6). The
 * prefilled original is never stored, so a changed value leaves no extra copy.
 *
 * Pure and side-effect free: the published page and the submit path run the
 * same functions, so the server never trusts a mark the page could not have
 * produced.
 */
import type { PropertyType } from '../databases/types'
import type { AnswerSet } from './conditions'
import { visibleFieldIds } from './conditions'
import type { FieldRules } from './fields'
import { validateValue } from './validate'

/** The query-string prefix that marks a parameter as a prefill (FPF-001 rule 2). */
export const PREFILL_KEY_PREFIX = 'prefill.'

/** What a prefill needs to know about one field. The published page maps its
 * own field shape onto this; the server maps the stored field onto it. */
export interface PrefillTarget {
  id: string
  propertyType: PropertyType
  readOnly: boolean
  rules: FieldRules
  /** Choice fields only: the option ids a link may name (the label is never
   * part of a link, FPF-001 rule 2). */
  optionIds?: string[]
}

/** Why a parameter was not applied. The reason is the only thing recorded:
 * never the value (FPF-003 rule 3). */
export type PrefillIgnoreReason = 'unknown' | 'not-allowed' | 'read-only' | 'invalid' | 'hidden'

export interface PrefillOutcome {
  /** The answers the page starts with. */
  answers: AnswerSet
  /** Field ids filled from the link, in form order. */
  applied: string[]
  /** Parameters that were not applied, by field id and reason. */
  ignored: { fieldId: string; reason: PrefillIgnoreReason }[]
}

/** One response field's prefill mark (FPF-002 rule 3). */
export interface PrefillMark {
  changed: boolean
}

const hasOwn = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)

/**
 * The `prefill.<fieldId>=<value>` pairs of a query string, keyed by field id.
 * Other parameters (the link id, the language) are not prefill and are skipped.
 * The first occurrence of a key wins, so a doubled key cannot override it.
 */
export function readPrefillParams(search: string): Record<string, string> {
  const out: Record<string, string> = {}
  const params = new URLSearchParams(search)
  params.forEach((value, key) => {
    if (!key.startsWith(PREFILL_KEY_PREFIX)) return
    const fieldId = key.slice(PREFILL_KEY_PREFIX.length)
    if (fieldId && !hasOwn(out, fieldId)) out[fieldId] = value
  })
  return out
}

/** Turn one link value into the typed answer its field takes, or null when the
 * text cannot be that type at all. The field's own validator runs after this. */
function parseParam(target: PrefillTarget, raw: string): unknown | null {
  switch (target.propertyType) {
    case 'title':
    case 'text':
    case 'date':
      return raw
    case 'number': {
      if (raw.trim() === '') return null
      const n = Number(raw)
      return Number.isFinite(n) ? n : null
    }
    case 'checkbox':
      if (raw === 'true') return true
      if (raw === 'false') return false
      return null
    case 'select':
      return target.optionIds?.includes(raw) ? raw : null
    case 'multi_select': {
      const ids = raw.split(',').filter((id) => id !== '')
      if (ids.length === 0 || !ids.every((id) => target.optionIds?.includes(id))) return null
      return ids
    }
    default:
      return null
  }
}

/**
 * Decide which link values fill which fields. A value applies only when the
 * field is allow-listed, writable, parses as its type and passes the field's
 * own validation, and the field is visible given the other applied values
 * (rule 6). An empty parameter is treated as absent.
 */
export function applyPrefill(
  fields: PrefillTarget[],
  params: Record<string, string>,
): PrefillOutcome {
  const ignored: PrefillOutcome['ignored'] = []
  const known = new Set(fields.map((f) => f.id))
  for (const key of Object.keys(params)) {
    if (!known.has(key)) ignored.push({ fieldId: key, reason: 'unknown' })
  }

  const candidate: AnswerSet = {}
  const considered: PrefillTarget[] = []
  for (const f of fields) {
    if (!hasOwn(params, f.id) || params[f.id] === '') continue
    if (f.rules.prefill !== true) {
      ignored.push({ fieldId: f.id, reason: 'not-allowed' })
      continue
    }
    if (f.readOnly) {
      ignored.push({ fieldId: f.id, reason: 'read-only' })
      continue
    }
    const value = parseParam(f, params[f.id])
    if (value === null || validateValue(f, value) !== null) {
      ignored.push({ fieldId: f.id, reason: 'invalid' })
      continue
    }
    candidate[f.id] = value
    considered.push(f)
  }

  // Rule 6: visibility is decided on the values this link applies, so a field
  // that a visibility rule hides at load is never filled.
  const visible = visibleFieldIds(fields, candidate)
  const answers: AnswerSet = {}
  const applied: string[] = []
  for (const f of considered) {
    if (!visible.has(f.id)) {
      ignored.push({ fieldId: f.id, reason: 'hidden' })
      continue
    }
    answers[f.id] = candidate[f.id]
    applied.push(f.id)
  }
  return { answers, applied, ignored }
}

/** A value's comparable form: an empty answer is null, and a multi-value answer
 * compares without regard to the order its options were ticked in. */
function comparable(value: unknown): string {
  if (value === undefined || value === null || value === '') return 'null'
  if (Array.isArray(value)) return JSON.stringify([...value].map(String).sort())
  return JSON.stringify(value)
}

/**
 * The marks a submission records (FPF-002 rules 3 and 6). `originals` is what
 * the link filled, as the page sent it back with the submission; `answers` is
 * what the person finally sent. Only allow-listed, writable fields whose
 * original still passes validation are marked, so a client cannot mark an
 * arbitrary field. Returns null when nothing was prefilled.
 */
export function prefillMarks(
  fields: PrefillTarget[],
  originals: Record<string, unknown>,
  answers: AnswerSet,
): Record<string, PrefillMark> | null {
  const marks: Record<string, PrefillMark> = {}
  for (const f of fields) {
    if (f.rules.prefill !== true || f.readOnly) continue
    if (!hasOwn(originals, f.id)) continue
    const original = originals[f.id]
    if (original === undefined || validateValue(f, original) !== null) continue
    marks[f.id] = { changed: comparable(original) !== comparable(answers[f.id]) }
  }
  return Object.keys(marks).length > 0 ? marks : null
}

/** The query string a link builder composes from the owner's sample values
 * (FPF-001 rule 2). Keys are field ids; values are encoded once. */
export function prefillQuery(values: Record<string, string>): string {
  const params = new URLSearchParams()
  for (const [fieldId, value] of Object.entries(values)) {
    if (value.trim() === '') continue
    params.set(`${PREFILL_KEY_PREFIX}${fieldId}`, value)
  }
  return params.toString()
}

/**
 * Whether a value looks like personal data (FPF-003 rule 6): an email address
 * or a phone-like run of digits. The link builder warns and still allows it.
 */
export function personalDataKind(value: string): 'email' | 'phone' | null {
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(value)) return 'email'
  const digits = value.replace(/[\s().+-]/g, '')
  if (/^\+?\d{7,15}$/.test(digits)) return 'phone'
  return null
}

/** The property types a link may fill (FPF-001 rule 1). A file answer never
 * comes from a link: a file is a person's own upload, not a typed value. */
export const PREFILLABLE_TYPES: readonly string[] = [
  'title',
  'text',
  'number',
  'date',
  'checkbox',
  'select',
  'multi_select',
]

/** Whether the owner may turn prefill on for this field: its type can be typed
 * into a link and the field takes input (FPF-001 rule 1, FPF-001 read-only rule). */
export function canPrefill(field: { propertyType: string; readOnly: boolean }): boolean {
  return !field.readOnly && PREFILLABLE_TYPES.includes(field.propertyType)
}

/** One personal-data warning per field whose link value looks like an email
 * address or a phone number (FPF-003 rule 6). The value itself is not returned,
 * only the field and the kind, so a warning can never repeat the detail. */
export function personalDataWarnings(
  values: Record<string, string>,
): { fieldId: string; kind: 'email' | 'phone' }[] {
  const out: { fieldId: string; kind: 'email' | 'phone' }[] = []
  for (const [fieldId, value] of Object.entries(values)) {
    const kind = personalDataKind(value)
    if (kind !== null) out.push({ fieldId, kind })
  }
  return out
}
