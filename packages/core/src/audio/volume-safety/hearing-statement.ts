/**
 * What the app does not claim about hearing (spec 08 file 24, AMB-2406). A
 * comfort limit for the app's own mix, nothing more.
 */

/** Rule 3 and 6: no medical or audiological term may appear in the copy. */
export const PROHIBITED_TERMS = [
  'hearing loss',
  'decibel',
  'audiological',
  'audiogram',
  'safe level',
  'protects your hearing',
]

/** Rules 1, 2 and 4: the two sentences, stating what the ceiling is and what decides the real level. */
export const HEARING_STATEMENT =
  'The app limits the level of its own mix to a comfortable ceiling. Your system volume and your headphones decide how loud it really is.'

/** Rule 5: audio settings, not a one time modal. */
export function whereShown(): 'audio-settings' {
  return 'audio-settings'
}

/** Rules 1 and 7: no protection claim and no listening duration advice. */
export function claimsProtection(): false {
  return false
}

export function givesDurationAdvice(): false {
  return false
}

/** Rule 6: the wording check over the prohibited list. */
export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  const found = PROHIBITED_TERMS.filter((term) => lowered.includes(term))
  return { clean: found.length === 0, found }
}
