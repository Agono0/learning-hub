/**
 * What the app claims about calm (spec 08 file 28, AMB-2806). Scenes describe
 * what they look like and what they do on screen, never what they do to a
 * person. The same prohibited terms check as the accessibility statements.
 */

/** Rules 1 and 3: effect claims and clinical language are refused. */
export const PROHIBITED_CLAIM_TERMS: string[] = [
  'reduce stress',
  'reduces stress',
  'relieve stress',
  'improve focus',
  'improves focus',
  'boost focus',
  'aid sleep',
  'aids sleep',
  'helps you sleep',
  'calm the nervous system',
  'calms the nervous system',
  'therapeutic',
  'clinically proven',
  'treats anxiety',
  'reduces anxiety',
  'heals',
  'cures',
]

/** Rule 4: the terms found in a piece of copy, lower case and in list order. */
export function claimViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_CLAIM_TERMS.filter((term) => lower.includes(term))
}

export interface DescriptionReview {
  ok: boolean
  /** Rule 5: the sentence that carried the claim, so review can name it. */
  sentence: string | null
}

/** Rules 2 and 5: a scene description describes the screen only. */
export function reviewSceneDescription(description: string): DescriptionReview {
  const sentences = description
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0)
  for (const sentence of sentences) {
    if (claimViolations(sentence).length > 0) return { ok: false, sentence }
  }
  return { ok: true, sentence: null }
}

/** Rule 7: the statement of scope, shown once in the gallery header. */
export const GALLERY_STATEMENT =
  'Scenes change what you see and hear. They do not claim an effect on you.'

export const STATEMENT_PLACEMENT = 'gallery-header' as const

/** Rule 6: no scene carries a health or mood benefit label, including in search. */
export function benefitLabelAllowed(): false {
  return false
}
