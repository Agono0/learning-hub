/**
 * What layering does not promise (spec 08 file 32, AMB-206). Descriptions say
 * what the sound is, never what it does to a person.
 */

/** Rules 1, 2 and 5: the prohibited claims, checked by wording test. */
export const PROHIBITED_CLAIMS = [
  'masks',
  'blocks noise',
  'makes the room quieter',
  'improves concentration',
  'improves sleep',
  'relaxes you',
  'helps you focus',
]

/** Rule 4: the help sentence, in plain words. */
export const LAYERING_STATEMENT = 'The app cannot hear your room, so it does not adapt to it.'

/** Rule 6: a pack with a masking or benefit claim is rejected at review, with the sentence named. */
export function reviewDescription(description: string): {
  accepted: boolean
  sentence: string | null
} {
  for (const sentence of description.split(/(?<=\.)\s+/)) {
    const lower = sentence.toLowerCase()
    const found = PROHIBITED_CLAIMS.find((claim) => lower.includes(claim))
    if (found) return { accepted: false, sentence: sentence.trim() }
  }
  return { accepted: true, sentence: null }
}

/** Rule 3: a description describes the sound. */
export function describesSoundOnly(description: string): boolean {
  return reviewDescription(description).accepted
}
