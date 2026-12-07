/**
 * Submission validation (FFM-003, FRM-003, FRM-020/021/022, spec 14.2).
 *
 * One pure function validates a submission against the form definition and
 * the database property schema together (rule 1): the browser and the
 * server run the same code (rule 7), and the same property validator the
 * editor uses (`validateCell`) runs here too, so a rule cannot exist on one
 * path only (FRM-020). A failed submission writes no row, no partial row
 * (rule 10) — the caller writes only on `ok`.
 */
import { checkLinkValue, linkWarningMessage } from '../databases/link-values'
import { assertSafePattern } from '../databases/formula/functions'
import { validateCell } from '../databases/properties'
import type { DatabaseProperty } from '../databases/types'
import { evaluateCondition, visibleFieldIds } from './conditions'
import type { AnswerSet } from './conditions'
import type { FormField } from './fields'
import { readRatingAnswer, ratingSpec } from './rating'

export interface FieldError {
  /** Stable machine code per field type (FFM-002 rule 9), never the value
   * (FFM-003 rule 9). */
  code: string
  message: string
}

export interface SubmissionResult {
  ok: boolean
  /** Per-field errors keyed by field id (rule 2). */
  errors: Record<string, FieldError>
  /** Form-level error when the submission as a whole fails (rule 2). */
  formError: string | null
  /** The values to write: visible fields only, hidden values discarded
   * (rule 3), read-only fields never accepted (FFM-002 rule 10). */
  values: Record<string, unknown>
}

const charLength = (s: string): number => [...s].length

/** The longest pattern a field may carry. It matches the cap inside `assertSafePattern` (FN-010)
 * rather than the database rule path's stricter 200, so this guard refuses nothing a formula pattern
 * may already hold. Length is the cheap guard, and a field pattern is compiled on every submission
 * a respondent sends. */
const MAX_PATTERN_LENGTH = 500

/** A pattern the server will not compile: the owner's rule is unusable, so the answer is refused
 * with a code of its own rather than judged against a pattern that was never applied. */
const PATTERN_UNUSABLE: FieldError = {
  code: 'pattern_unsafe',
  message: 'This field cannot check the answer format. Ask the form owner to fix it.',
}

/**
 * Check one answer against a field's pattern. The pattern is owner-authored and compiled here, on
 * the public submit path, so it gets the guard a formula pattern gets: `assertSafePattern` refuses
 * a backreference, lookbehind and a repeated group that already repeats. That is a narrowing and
 * not a proof - nested quantifiers elsewhere and alternation blowups pass it - so the length cap
 * above is doing real work. A refused pattern, or one that will not compile at all (a version
 * restored from before the builder's check, or a row written straight to the database), is a field
 * error, never a throw: the owner's pattern must not turn a respondent's submit into a 500.
 */
function patternError(pattern: string, value: string): FieldError | null {
  if (pattern.length > MAX_PATTERN_LENGTH) return PATTERN_UNUSABLE
  try {
    assertSafePattern(pattern)
  } catch {
    return PATTERN_UNUSABLE
  }
  let compiled: RegExp
  try {
    compiled = new RegExp(pattern)
  } catch {
    return PATTERN_UNUSABLE
  }
  return compiled.test(value)
    ? null
    : { code: 'pattern', message: 'The value does not match the required format' }
}

export function validateValue(
  field: Pick<FormField, 'propertyType' | 'rules'>,
  value: unknown,
): FieldError | null {
  const rules = field.rules
  switch (field.propertyType) {
    case 'title':
    case 'text': {
      if (typeof value !== 'string') return { code: 'not_text', message: 'Enter text' }
      // FRM-021: character limits count characters, tested with Arabic text.
      if (rules.maxChars !== undefined && charLength(value) > rules.maxChars)
        return { code: 'too_long', message: `At most ${rules.maxChars} characters` }
      if (rules.pattern) {
        const pattern = patternError(rules.pattern, value)
        if (pattern) return pattern
      }
      return null
    }
    case 'url':
    case 'email': {
      if (typeof value !== 'string') return { code: 'not_text', message: 'Enter text' }
      // The same rules the database cell uses (DBS-016). A cell keeps a bad value as text with a
      // warning; a public form refuses it, so a link field never collects an unsafe address.
      const check = checkLinkValue(field.propertyType, value)
      if (check.status === 'text')
        return { code: check.warning, message: linkWarningMessage(check.warning, 'en') }
      return null
    }
    case 'number': {
      // RSF-001 rule 3: a rating is one whole point of the stated scale. The
      // value carries its own scale, and an answer given on a different scale
      // is refused rather than reinterpreted (rule 1).
      const rating = ratingSpec(rules)
      if (rating) {
        const answer = readRatingAnswer(value)
        if (!answer) return { code: 'not_rating', message: `Choose 1 to ${rating.scale}` }
        if (answer.scale !== rating.scale)
          return { code: 'rating_scale', message: 'This rating uses a different scale' }
        return null
      }
      if (typeof value !== 'number' || Number.isNaN(value))
        return { code: 'not_number', message: 'Enter a number' }
      // FFM-002 rule 3: out of range is an error, never a silent clamp.
      if (rules.min !== undefined && value < rules.min)
        return { code: 'below_min', message: `At least ${rules.min}` }
      if (rules.max !== undefined && value > rules.max)
        return { code: 'above_max', message: `At most ${rules.max}` }
      return null
    }
    case 'select':
    case 'multi_select': {
      // Option membership is enforced by validateCell below against the live
      // property config (FRM-003); here we only check shape and count.
      if (field.propertyType === 'select') {
        if (typeof value !== 'string') return { code: 'not_option', message: 'Choose an option' }
      } else {
        if (!Array.isArray(value) || value.some((v) => typeof v !== 'string'))
          return { code: 'not_options', message: 'Choose one or more options' }
        if (rules.maxOptions !== undefined && value.length > rules.maxOptions)
          return { code: 'too_many', message: `Choose at most ${rules.maxOptions}` }
      }
      return null
    }
    case 'date': {
      if (typeof value !== 'string' || Number.isNaN(Date.parse(value)))
        return { code: 'not_date', message: 'Enter a valid date' }
      return null
    }
    case 'checkbox': {
      if (typeof value !== 'boolean') return { code: 'not_boolean', message: 'Answer yes or no' }
      return null
    }
    default:
      return { code: 'unsupported', message: 'This field cannot accept input' }
  }
}

/**
 * Validate one submission. The `properties` argument is the live database
 * property list, so both the field rule and the property type apply
 * (rule 1). `now`-independent and side-effect free.
 */
export function validateSubmission(
  fields: FormField[],
  properties: DatabaseProperty[],
  answers: AnswerSet,
): SubmissionResult {
  const errors: Record<string, FieldError> = {}
  const values: Record<string, unknown> = {}
  const visible = visibleFieldIds(fields, answers)

  // Rule 4: an unknown field id is rejected with the id named, never
  // silently ignored.
  const known = new Set(fields.map((f) => f.id))
  for (const key of Object.keys(answers)) {
    if (!known.has(key)) {
      return {
        ok: false,
        errors: {},
        formError: `Unknown field: ${key}`,
        values: {},
      }
    }
  }

  for (const field of fields) {
    const raw = answers[field.id]
    const present = raw !== undefined && raw !== null && raw !== ''
    if (!visible.has(field.id)) {
      // Rule 3 / FFM-005 rule 5: hidden fields are not required, not
      // validated, and any crafted value is discarded.
      continue
    }
    if (field.readOnly) continue // never accepts an edit (FFM-002 rule 10)
    if (!present) {
      if (field.required) errors[field.id] = { code: 'required', message: 'This field is required' }
      continue
    }
    const fieldError = validateValue(field, raw)
    if (fieldError) {
      errors[field.id] = fieldError
      continue
    }
    // The property schema applies too (rule 1, FRM-020). A property deleted
    // from the database makes the field broken (FFM-001 rule 4): refuse.
    const property = properties.find((p) => p.id === field.propertyId)
    if (!property || property.deletedAt !== null) {
      errors[field.id] = { code: 'broken', message: 'This field is no longer available' }
      continue
    }
    if (field.propertyType === 'title') continue // the row title is validated at write time
    // RSF-001 rule 4: a rating answer is self-describing (`{ rating, scale }`)
    // and was validated above, so the property's own number check would only
    // reject the object that carries the scale. The database mirror writes the
    // point itself (packages/db forms repo).
    if (field.propertyType === 'number' && ratingSpec(field.rules)) {
      values[field.id] = raw
      continue
    }
    try {
      validateCell(property, raw)
    } catch {
      errors[field.id] = { code: 'invalid_value', message: 'The value is not valid for this field' }
      continue
    }
    values[field.id] = raw
  }

  return { ok: Object.keys(errors).length === 0, errors, formError: null, values }
}

/**
 * Idempotency (FRS-004): hash a client key for storage (rule 9: keys are
 * stored hashed so a leaked table cannot replay a submission). The hash is
 * scoped to the form by the caller using `${formId}:${key}` as input
 * (rule 4).
 */
export async function hashSubmissionKey(scopedKey: string): Promise<string> {
  const data = new TextEncoder().encode(scopedKey)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Re-export for the submit path's hidden-field check parity tests. */
export { evaluateCondition, visibleFieldIds }
