/**
 * Condition evaluation for rules (AUE-001 rule 2, spec 14.5).
 *
 * Conditions are all-must-hold and reuse the form visibility operators, so a builder user
 * learns one set. A condition names a dotted path into the trigger object. A path that
 * resolves to nothing is "empty" (so `is_empty` is true), never an error: a rule must not
 * fail because an optional property was missing on one object.
 */
import { evaluateCondition } from '../forms/conditions'
import type { RuleCondition } from './model'

/** Read a dotted path (`payload.grade`, `object.tags.0`). Missing steps give undefined. */
export function readPath(root: unknown, path: string): unknown {
  let cur: unknown = root
  for (const step of path.split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[step]
  }
  return cur
}

/** Every condition must hold. An empty list holds. */
export function conditionsHold(conditions: readonly RuleCondition[], subject: unknown): boolean {
  return conditions.every((c) =>
    evaluateCondition(
      { fieldId: '_', operator: c.operator, ...(c.value === undefined ? {} : { value: c.value }) },
      { _: readPath(subject, c.path) },
    ),
  )
}

/** The paths of a condition list that resolve to nothing: shown by the dry run (AUE-009). */
export function unresolvedPaths(conditions: readonly RuleCondition[], subject: unknown): string[] {
  return conditions.filter((c) => readPath(subject, c.path) === undefined).map((c) => c.path)
}
