/**
 * @file wording.ts
 * @description What a confirmation says (spec 16.55 CNF-002).
 *
 * A dialog whose button says "OK" asks the reader to remember what they clicked two seconds ago, and
 * the reader who is moving fast clicks it. The button names the action and the thing: "Delete note",
 * "Delete 12 notes". Cancel is where the keyboard already is, so the reflex keystroke is the safe one.
 *
 * This module builds the labels and checks them. It does not render anything, and it does not guess
 * how a noun pluralises in a language it does not know: the caller passes the noun in the form the
 * catalog gave it for that count.
 */

import type { Translator } from '../i18n'

/** The labels a confirmation shows. */
export interface ConfirmWording {
  /** The action button, which names the verb and the thing. */
  confirm: string
  /** The way out, which is the default focus. */
  cancel: string
  /** Cancel holds the focus when the dialog opens, so the reflex key is the safe one. */
  defaultFocus: 'cancel'
}

export interface ConfirmInput {
  /** The verb the reader is agreeing to, such as "Delete". */
  verb: string
  /** The thing, in the singular form the catalog gives it. */
  noun: string
  /** The same thing in the plural form the catalog gives it, used when the count is more than one. */
  nounPlural: string
  /** How many, when the action touches more than one item. */
  count?: number
}

/**
 * The labels for a confirmation (rules 1 to 3): a verb and the thing, a count when there is one, and
 * Cancel as the default focus.
 */
export function confirmWording(input: ConfirmInput, t: Translator): ConfirmWording {
  const count = input.count ?? 1
  const confirm =
    count > 1
      ? t.t('destructive.confirm.buttonCount', {
          verb: input.verb,
          count: String(count),
          noun: input.nounPlural,
        })
      : t.t('destructive.confirm.button', { verb: input.verb, noun: input.noun })
  return { confirm, cancel: t.t('destructive.confirm.cancel'), defaultFocus: 'cancel' }
}

/** Labels that name nothing, which a confirmation button must never use (rule 1). */
const WEAK_LABELS = new Set(['ok', 'okay', 'yes', 'confirm', 'continue', 'proceed', 'submit'])

/**
 * True when a label is too weak for a confirmation button (rule 1). This is the copy check: "OK" and
 * "Yes" pass no information to a reader who is about to lose something.
 */
export function isWeakConfirmLabel(label: string): boolean {
  return WEAK_LABELS.has(label.trim().toLowerCase())
}
