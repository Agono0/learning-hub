/**
 * Publishing a form from the owner's side (SOP-001 rule 5, spec 14.50).
 *
 * The publish route already enforces what may be published (a broken field
 * refuses the publish, FFM-009 rule 7). What it cannot decide is whether the
 * owner has actually seen the consequence of publishing an open-ended form:
 * the moment a form without an opening moment goes live it accepts responses
 * from anyone holding the link, and that is the common mistake the scheduled
 * opening exists to prevent.
 *
 * So the ask is a value, not a dialog: the surface asks, and the answer is
 * recorded in the form's settings. `openingConfirmed` is written once, on the
 * owner's yes, and the same question never returns for that form. A form that
 * later gets an opening moment needs no ask at all, and clearing the moment
 * brings the question back exactly once more, because the form is open-ended
 * again and the earlier yes was about a different shape of the form.
 */
import { FormError } from './model'

/** The settings key that records the owner's yes (rule 5). */
export const OPENING_CONFIRMED_KEY = 'openingConfirmed'

/**
 * Whether publishing should ask about the opening. True when the form has no
 * scheduled opening and the owner has not already confirmed that it should be
 * open-ended.
 */
export function needsOpeningAsk(
  settings: Record<string, unknown>,
  opensAt: string | null,
): boolean {
  if (opensAt !== null) return false
  return settings[OPENING_CONFIRMED_KEY] !== true
}

/**
 * The settings patch that records the yes. It is a plain settings write so it
 * travels the same path as every other form setting and needs no migration.
 */
export function confirmOpenEnded(settings: Record<string, unknown>): Record<string, unknown> {
  return { ...settings, [OPENING_CONFIRMED_KEY]: true }
}

/**
 * The one action a form's state allows next, so a surface never offers a
 * button the server would refuse (FRS-001 rule 1: publish and close are
 * explicit owner actions, and a broken form goes back to draft first).
 */
export type FormOwnerAction = 'publish' | 'close' | 'reopen' | 'fix'

export function ownerActionFor(state: string): FormOwnerAction | null {
  if (state === 'draft') return 'publish'
  if (state === 'published') return 'close'
  if (state === 'closed') return 'reopen'
  if (state === 'broken') return 'fix'
  return null
}

/** A publish of a form that has no fields at all would be an empty page. */
export function assertPublishable(fieldCount: number): void {
  if (fieldCount === 0)
    throw new FormError('empty_form', 'Add at least one field before publishing')
}
