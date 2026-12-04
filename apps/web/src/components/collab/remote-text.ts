/**
 * What to do with a merged remote text for one row (COL-010).
 *
 * The trigger for the bug this exists to prevent: a remote op lands on a row that is not currently
 * rendered - scrolled out of the mounted window, inside a collapsed toggle, or simply not in this
 * view. The field lookup finds nothing, and the old code returned there: the merged text was neither
 * written into a field nor persisted, so the row's saved text never changed and `updated_at` never
 * moved. The author saw their own copy, the other person never received the edit, and nothing raised
 * an error. So the rule is: a row with no field still persists the merged text; only a row whose
 * text already equals the merged text is a no-op.
 */
export interface RemoteTextPlan {
  /** The value to write into a rendered field, or null when the row has no field on screen. */
  fieldWrite: string | null
  /** The text to persist, or null when there is nothing to persist. */
  persistText: string | null
}

export function planRemoteText(input: {
  hasField: boolean
  /** The field's current value, when there is a field. */
  fieldValue?: string | null
  /** The row's saved text before this op. */
  currentText: string
  /** The merged text the op produced. */
  mergedText: string
}): RemoteTextPlan {
  if (input.mergedText === input.currentText) return { fieldWrite: null, persistText: null }
  if (!input.hasField) return { fieldWrite: null, persistText: input.mergedText }
  if (input.fieldValue === input.mergedText) return { fieldWrite: null, persistText: null }
  return { fieldWrite: input.mergedText, persistText: input.mergedText }
}
