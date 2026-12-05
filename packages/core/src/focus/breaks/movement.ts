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

/**
 * Rule 4, in the language the prompt is read in: the same eight rules have to hold in Arabic, and
 * a substring check on the English list alone would let an Arabic line through (AMB-2502).
 */
export const PROHIBITED_TERMS_AR = [
  'سعرة',
  'سعرات',
  'وزن',
  'وضعية',
  'قوام',
  'ألم',
  'الألم',
  'إصابة',
  'إصابات',
  'صحة',
  'حرق',
  'إجهاد',
]

export interface MovementPrompt {
  text: string
  seatedAlternative: string
}

/**
 * Rules 2 and 3: the twenty prompts, as catalog keys. This module owns which prompts exist and in
 * what order; the lane catalog owns the sentences, in both locales
 * (i18n/catalogs/lanes/c4c-focus-movement.ts and its .ar.ts).
 */
export const MOVEMENT_PROMPT_KEYS: readonly { text: string; seated: string }[] = [
  { text: 'c4c.movement.p1', seated: 'c4c.movement.p1.seated' },
  { text: 'c4c.movement.p2', seated: 'c4c.movement.p2.seated' },
  { text: 'c4c.movement.p3', seated: 'c4c.movement.p3.seated' },
  { text: 'c4c.movement.p4', seated: 'c4c.movement.p4.seated' },
  { text: 'c4c.movement.p5', seated: 'c4c.movement.p5.seated' },
  { text: 'c4c.movement.p6', seated: 'c4c.movement.p6.seated' },
  { text: 'c4c.movement.p7', seated: 'c4c.movement.p7.seated' },
  { text: 'c4c.movement.p8', seated: 'c4c.movement.p8.seated' },
  { text: 'c4c.movement.p9', seated: 'c4c.movement.p9.seated' },
  { text: 'c4c.movement.p10', seated: 'c4c.movement.p10.seated' },
  { text: 'c4c.movement.p11', seated: 'c4c.movement.p11.seated' },
  { text: 'c4c.movement.p12', seated: 'c4c.movement.p12.seated' },
  { text: 'c4c.movement.p13', seated: 'c4c.movement.p13.seated' },
  { text: 'c4c.movement.p14', seated: 'c4c.movement.p14.seated' },
  { text: 'c4c.movement.p15', seated: 'c4c.movement.p15.seated' },
  { text: 'c4c.movement.p16', seated: 'c4c.movement.p16.seated' },
  { text: 'c4c.movement.p17', seated: 'c4c.movement.p17.seated' },
  { text: 'c4c.movement.p18', seated: 'c4c.movement.p18.seated' },
  { text: 'c4c.movement.p19', seated: 'c4c.movement.p19.seated' },
  { text: 'c4c.movement.p20', seated: 'c4c.movement.p20.seated' },
]

/** The prompt a break shows, as keys the catalog resolves in whichever locale is active. */
export function promptAt(index: number): { text: string; seated: string } {
  return MOVEMENT_PROMPT_KEYS[index] ?? MOVEMENT_PROMPT_KEYS[0]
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
  const found = [...PROHIBITED_TERMS, ...PROHIBITED_TERMS_AR].filter((term) =>
    lowered.includes(term),
  )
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
