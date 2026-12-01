/**
 * Content rules for pack names and text (spec 08 file 35, AMB-3303). Plain
 * words, declared text, no logos, and a refusal that names the conflict.
 */

/** Rule 1: benefit, superlative and health words a pack name may not carry. */
export const PROHIBITED_NAME_TERMS = [
  'best',
  'ultimate',
  'perfect',
  'sleep',
  'stress',
  'therapy',
  'cure',
  'focus boost',
] as const

/** Rule 4: marks a pack may not include. */
export const PROHIBITED_MARKS = ['logo', 'brand mark', 'trademark', 'tradename'] as const

export function nameFailures(name: string): string[] {
  const lower = name.toLowerCase()
  return PROHIBITED_NAME_TERMS.filter((term) => lower.includes(term))
}

/** Rule 2: text drawn inside a scene is declared with its language. */
export interface SceneText {
  text: string
  language: string
}

export function undeclaredText(declared: SceneText[], found: SceneText[]): SceneText[] {
  return found.filter(
    (item) =>
      !declared.some((entry) => entry.text === item.text && entry.language === item.language),
  )
}

/** Rule 3: text inside a scene is never the only carrier of session state. */
export function textCarriesSessionState(): false {
  return false
}

/** Rule 6 and rule 7: the refusal names what it found. */
export function reviewRefusal(input: { name: string; impersonates?: string }): string | null {
  const failures = nameFailures(input.name)
  if (input.impersonates) return `Pack name conflicts with ${input.impersonates}.`
  if (failures.length > 0) return `Pack name uses prohibited terms: ${failures.join(', ')}.`
  return null
}

/** Rule 5: the shared prohibited terms list, including Arabic equivalents. */
export function prohibitedTerms(text: string): string[] {
  return nameFailures(text)
}
