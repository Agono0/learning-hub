/**
 * Movement prompts the user opted into (spec 08 file 25, AMB-2502). Off by
 * default, one sentence, a seated alternative, and nothing tracked.
 */

/** Rule 3: the list size and the no repeat rule. */
export const MOVEMENT_PROMPTS = 20

/** Rule 4: no prompt may carry any of these. */
export const PROHIBITED_TERMS = [
  'calorie',
  'weight',
  'posture',
  'pain',
  'injury',
  'health',
  'burn',
  'strain',
]

export interface MovementPrompt {
  text: string
  seatedAlternative: string
}

/** Rule 1: off unless the user turned it on in break settings. */
export function enabledByDefault(): false {
  return false
}

/** Rule 3: the next prompt never repeats the previous one. */
export function nextPrompt(input: { index: number; previousIndex: number | null }): number {
  const candidate = ((input.index % MOVEMENT_PROMPTS) + MOVEMENT_PROMPTS) % MOVEMENT_PROMPTS
  if (input.previousIndex === null || candidate !== input.previousIndex) return candidate
  return (candidate + 1) % MOVEMENT_PROMPTS
}

/** Rules 4 and 5: the wording is checked and every prompt carries a seated alternative. */
export function accepts(prompt: MovementPrompt): { accepted: boolean; reason: string | null } {
  const lowered = `${prompt.text} ${prompt.seatedAlternative}`.toLowerCase()
  const found = PROHIBITED_TERMS.filter((term) => lowered.includes(term))
  if (found.length > 0) return { accepted: false, reason: `Uses ${found.join(', ')}.` }
  if (prompt.seatedAlternative.trim().length === 0)
    return { accepted: false, reason: 'No seated alternative.' }
  return { accepted: true, reason: null }
}

/** Rules 6 and 7: nothing is timed, scored or inferred. */
export function tracked(): false {
  return false
}

export function infersNeed(): false {
  return false
}
