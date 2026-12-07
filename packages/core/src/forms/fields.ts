/**
 * Form fields (FFM-002, spec 14.2).
 *
 * A field maps one database property onto the form with its own label, help
 * text, required flag and per-type rules (FFM-001 rule 2: these are view
 * settings and never overwrite property names). The field picker offers only
 * writable property types (FFM-001 rule 6). Visibility conditions live in
 * `conditions.ts`; validation in `validate.ts`.
 */
import type { PropertyType } from '../databases/types'
import { assertSafePattern } from '../databases/formula/functions'
import {
  FORM_LIMITS,
  FormError,
  NON_WRITABLE_PROPERTY_TYPES,
  WRITABLE_PROPERTY_TYPES,
} from './model'
import type { VisibilityCondition } from './conditions'
import { assertRatingRules } from './rating'

/**
 * Per-type field rules (FFM-002). Optional keys apply only where the type
 * supports them; unknown keys are refused by {@link assertFieldRules} so a
 * stored rule can never be misread as a different unit or type.
 */
export interface FieldRules {
  /** Text: character limit, counted in characters not bytes (FRM-021). */
  maxChars?: number
  /** Text: a regex the value must match. */
  pattern?: string
  /** Number: inclusive bounds. Out of range is a field error, never a
   * silent clamp (FFM-002 rule 3). */
  min?: number
  max?: number
  /** Rating (RSF-001): a number field with a stated scale is a rating. The
   * scale is 3 to 10 whole points, the shape is how it is drawn, and the two
   * labels are optional owner text at the ends. */
  scale?: number
  shape?: 'stars' | 'numbers' | 'bar'
  lowLabel?: string
  highLabel?: string
  /** Multi select: maximum chosen options (rule 2). */
  maxOptions?: number
  /** File: per-file byte limit, count limit and accepted mime list
   * (FFM-006 rule 1). */
  maxFileBytes?: number
  maxFiles?: number
  acceptedMimes?: string[]
  /** Text handling: markup is stripped or refused (FFM-003 rule 6). */
  markup?: 'strip' | 'refuse'
  /** Visibility condition (FFM-005), validated by conditions.ts. */
  visibleWhen?: VisibilityCondition
  /** Prefill allow-list (FPF-001 rule 1): only a field marked here may be
   * filled from a link, and a parameter for any other field is ignored. */
  prefill?: boolean
}

export interface FormField {
  id: string
  formId: string
  /** One database property (FRM-001). */
  propertyId: string
  /** The property type at build time. If the database later changes the
   * type, the field is marked broken (FFM-002 rule 8): the builder never
   * guesses a conversion. */
  propertyType: PropertyType
  label: string
  help: string
  required: boolean
  /** Read-only shows a value and never accepts an edit (FFM-002 rule 10). */
  readOnly: boolean
  /** Position as an index; the builder renders in ascending order. */
  position: number
  /** Section grouping (FFM-004 rule 1); null when the form has no sections. */
  sectionId: string | null
  /** Default used when the property is hidden from the form (FFM-001
   * rule 5); null means the property is left null on submit. */
  defaultValue: unknown
  rules: FieldRules
}

/** Builder-facing state (FFM-001 rule 4): a removed property leaves the
 * field broken until the author fixes or deletes it. */
export type FieldHealth = 'ok' | 'broken' | 'type-changed'

/**
 * Whether a property type can be offered in the field picker. Formula,
 * rollup and audit types are refused (FFM-001 rule 6, FRM-001).
 */
export function isWritablePropertyType(type: string): boolean {
  if ((NON_WRITABLE_PROPERTY_TYPES as readonly string[]).includes(type)) return false
  return (WRITABLE_PROPERTY_TYPES as readonly string[]).includes(type)
}

/**
 * Validate a field definition as the builder saves it. Throws FormError with
 * a stable code; the builder turns the code into inline text.
 */
export function assertValidField(
  field: Pick<FormField, 'propertyType' | 'label' | 'help' | 'required' | 'readOnly' | 'rules'>,
): void {
  if (!isWritablePropertyType(field.propertyType))
    throw new FormError(
      'unwritable_type',
      `A ${field.propertyType} property cannot be a form field`,
    )
  if (!field.label.trim() || field.label.length > FORM_LIMITS.labelChars)
    throw new FormError('bad_label', `A field label is 1 to ${FORM_LIMITS.labelChars} characters`)
  if (field.help.length > FORM_LIMITS.helpChars)
    throw new FormError('bad_help', `Help text is at most ${FORM_LIMITS.helpChars} characters`)
  // FFM-002 rule 10: a read-only field never accepts input, so requiring it
  // would make the form uncompletable.
  if (field.readOnly && field.required)
    throw new FormError('readonly_required', 'A read-only field cannot also be required')
  assertFieldRules(field.propertyType, field.rules)
}

/** Rule keys each property type supports; anything else is refused so a
 * stale or mistyped rule never silently applies. */
const RULE_KEYS_BY_TYPE: Record<string, (keyof FieldRules)[]> = {
  title: ['maxChars', 'pattern', 'markup', 'visibleWhen', 'prefill'],
  text: ['maxChars', 'pattern', 'markup', 'visibleWhen', 'prefill'],
  number: ['min', 'max', 'scale', 'shape', 'lowLabel', 'highLabel', 'visibleWhen', 'prefill'],
  select: ['visibleWhen', 'prefill'],
  multi_select: ['maxOptions', 'visibleWhen', 'prefill'],
  date: ['visibleWhen', 'prefill'],
  // The link rules own the length and the shape (databases/link-values.ts), so no maxChars or pattern.
  url: ['visibleWhen'],
  email: ['visibleWhen'],
  checkbox: ['visibleWhen', 'prefill'],
  file: ['maxFileBytes', 'maxFiles', 'acceptedMimes', 'visibleWhen'],
}

export function assertFieldRules(propertyType: string, rules: FieldRules): void {
  const allowed = RULE_KEYS_BY_TYPE[propertyType]
  if (!allowed) throw new FormError('unwritable_type', `Unknown field type ${propertyType}`)
  for (const key of Object.keys(rules)) {
    if (!(allowed as string[]).includes(key))
      throw new FormError('bad_rule', `Rule ${key} does not apply to a ${propertyType} field`)
  }
  if (rules.maxChars !== undefined && (!Number.isInteger(rules.maxChars) || rules.maxChars < 1))
    throw new FormError('bad_rule', 'maxChars is a positive character count')
  if (rules.pattern !== undefined) {
    // FN-010, applied where the pattern is stored rather than where an answer is judged. The
    // 500-character cap lives inside the guard, so the two paths cannot drift apart: a pattern that
    // could never be compiled safely cannot be saved in the first place, and the public submit path
    // never has to refuse an answer because of a rule the builder accepted.
    try {
      assertSafePattern(rules.pattern)
    } catch {
      throw new FormError('bad_rule', 'The pattern is too long or would need backtracking to check')
    }
    try {
      new RegExp(rules.pattern)
    } catch {
      throw new FormError('bad_rule', 'The pattern is not a valid regular expression')
    }
  }
  if (rules.min !== undefined && rules.max !== undefined && rules.min > rules.max)
    throw new FormError('bad_rule', 'The minimum cannot exceed the maximum')
  if (
    rules.maxOptions !== undefined &&
    (!Number.isInteger(rules.maxOptions) || rules.maxOptions < 1)
  )
    throw new FormError('bad_rule', 'maxOptions is a positive count')
  // RSF-001 rules 1 to 3: the scale, its shape and the end labels.
  if (propertyType === 'number') assertRatingRules(rules)
}

/**
 * Field health against the live database (FFM-001 rule 4, FFM-002 rule 8):
 * the property exists and its type still matches what the builder saved.
 */
export function fieldHealth(
  field: Pick<FormField, 'propertyId' | 'propertyType'>,
  properties: { id: string; type: string; deletedAt: number | null }[],
): FieldHealth {
  const property = properties.find((p) => p.id === field.propertyId)
  if (!property || property.deletedAt !== null) return 'broken'
  if (property.type !== field.propertyType) return 'type-changed'
  return 'ok'
}

/** The form-level limits check (FFM-009 rules 1 and 2): returns the limit
 * name that adding one more field would break, or null. The builder uses
 * the name to disable the add action. */
export function limitReached(fields: FormField[], sections: number): string | null {
  if (fields.length >= FORM_LIMITS.fields) return 'fields'
  if (sections >= FORM_LIMITS.sections) return 'sections'
  if (fields.filter((f) => f.rules.visibleWhen).length >= FORM_LIMITS.conditions)
    return 'conditions'
  if (
    fields.filter((f) => f.propertyType === ('file' as PropertyType)).length >=
    FORM_LIMITS.fileFields
  )
    return 'fileFields'
  return null
}
