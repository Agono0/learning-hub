/**
 * Conditional visibility between fields (FFM-005, spec 14.2).
 *
 * A field shows only when another answer matches a condition. Conditions are
 * evaluated on every answer change in one pass, in field order (rule 4), and
 * the server runs the same evaluation from stored answers before validating
 * (rule 9), so this module is shared by the browser and the submit path —
 * one evaluation function, one parity test (FFM-003 rule 7).
 */
import { FormError } from './model'

/** Operators (rule 1). The set is closed; the builder offers no others. */
export const CONDITION_OPERATORS = [
  'is',
  'is_not',
  'is_empty',
  'is_not_empty',
  'contains',
  'gt',
  'lt',
] as const
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number]

export interface VisibilityCondition {
  /** The trigger field. Must be on the same form and earlier (rule 2). */
  fieldId: string
  operator: ConditionOperator
  value?: unknown
}

/** One answer set: field id to the raw value the submitter gave. */
export type AnswerSet = Record<string, unknown>

function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

/** Evaluate one condition against the answers. Multi-select `is` means the
 * chosen options contain the value; `contains` works on strings and arrays. */
export function evaluateCondition(condition: VisibilityCondition, answers: AnswerSet): boolean {
  const value = answers[condition.fieldId]
  switch (condition.operator) {
    case 'is':
      if (Array.isArray(value)) return value.includes(condition.value)
      return value === condition.value
    case 'is_not':
      if (Array.isArray(value)) return !value.includes(condition.value)
      return value !== condition.value
    case 'is_empty':
      return isEmptyValue(value)
    case 'is_not_empty':
      return !isEmptyValue(value)
    case 'contains':
      if (typeof value === 'string') return value.includes(String(condition.value ?? ''))
      if (Array.isArray(value)) return value.includes(condition.value)
      return false
    case 'gt':
      return (
        typeof value === 'number' && typeof condition.value === 'number' && value > condition.value
      )
    case 'lt':
      return (
        typeof value === 'number' && typeof condition.value === 'number' && value < condition.value
      )
  }
}

/**
 * Builder-side validation of a condition (rules 2, 3 and 7): the trigger
 * field must exist on the same form, appear earlier than the dependent
 * field, and not be the field itself. Nested conditions are refused in the
 * first release (rule 7), so a trigger field may not itself carry one.
 */
export function assertValidCondition(
  dependentFieldId: string,
  condition: VisibilityCondition,
  orderedFields: { id: string; rules: { visibleWhen?: unknown } }[],
): void {
  if (!(CONDITION_OPERATORS as readonly string[]).includes(condition.operator))
    throw new FormError('bad_condition', `Unknown operator ${condition.operator}`)
  if (condition.fieldId === dependentFieldId)
    throw new FormError('bad_condition', 'A field cannot depend on itself')
  const triggerIndex = orderedFields.findIndex((f) => f.id === condition.fieldId)
  if (triggerIndex === -1)
    throw new FormError('bad_condition', 'The condition names a field that is not on this form')
  const dependentIndex = orderedFields.findIndex((f) => f.id === dependentFieldId)
  if (dependentIndex !== -1 && triggerIndex > dependentIndex)
    throw new FormError(
      'bad_condition',
      'The condition names a later field; the trigger must come first',
    )
  if (orderedFields[triggerIndex].rules.visibleWhen)
    throw new FormError('bad_condition', 'Nested conditions are not supported')
}

/**
 * Compute the visible field ids for an answer set (rule 4: one pass, field
 * order). A hidden field's stored value is discarded by the caller
 * (rule 6); this function only decides visibility.
 */
export function visibleFieldIds(
  fields: { id: string; rules: { visibleWhen?: VisibilityCondition } }[],
  answers: AnswerSet,
): Set<string> {
  const visible = new Set<string>()
  for (const field of fields) {
    const condition = field.rules.visibleWhen
    if (!condition || evaluateCondition(condition, answers)) visible.add(field.id)
  }
  return visible
}
