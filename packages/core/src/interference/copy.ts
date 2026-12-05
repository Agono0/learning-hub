/**
 * The fixed sentences the interference report and pair advice are built from.
 *
 * Each one is a constant, keyed by the catalog key a screen translates it with
 * (`interference.copy.*`, lane `interference-page`). The report and the advice still return plain
 * English strings, so every consumer that reads text keeps working. `fixedCopyKey` is the reverse
 * lookup: given a string the core produced, it names the catalog key when that string is one of
 * these constants.
 *
 * Sentences with a number, a card's own words or a conditional clause in them are composed at
 * runtime from data and are not in this table. A screen leaves those as they came.
 */
export const FIXED_COPY = {
  'interference.copy.caveat.text':
    'Similarity is measured on card text only. A pair can look alike on paper and never be confused, or be confused for reasons the text does not show.',
  'interference.copy.caveat.observational':
    'Review evidence is observational: cards reviewed close together may share a hard topic. The similarity thresholds are heuristics, not validated cut-offs.',
  'interference.copy.caveat.spelling':
    'Words are matched by spelling. Synonyms are not linked, and text in Chinese, Japanese or Korean is compared by character pairs.',
  'interference.copy.caveat.truncated':
    'Too many cards or pairs in scope: only part was checked. Narrow the audit to one deck.',
  'interference.copy.advice.reviewOrder':
    'Use the review order option to keep lookalikes apart within a session.',
  'interference.copy.headline.tooFew': 'Fewer than two usable cards. Nothing to compare.',
  'interference.copy.nearDuplicate.headline': 'These two cards ask nearly the same thing.',
  'interference.copy.nearDuplicate.step':
    'Merge them or delete one. Reviewing both only doubles the work.',
  'interference.copy.sameCue.headline':
    'Almost the same question with different answers. Learning one makes the other harder.',
  'interference.copy.sameCue.drill':
    'Run the discrimination drill below once, then review the two on different days.',
  'interference.copy.sameCue.contrast':
    'Add a one-line contrast to each answer ("not X, because ...").',
  'interference.copy.sameTarget.headline':
    'Two different cues lead to the same answer. That is usually fine, but each cue is weaker.',
  'interference.copy.sameTarget.check':
    'Check that both cards are needed. Keep both if they test different routes to the answer.',
  'interference.copy.sameTarget.merge': 'If one is a rewording of the other, merge them.',
  'interference.copy.lookalike.headline':
    'Both the question and the answer look alike, so they are easy to swap.',
  'interference.copy.lookalike.stable': 'Learn one until it is stable, then introduce the other.',
  'interference.copy.lookalike.drill': 'Run the discrimination drill below.',
} as const

export type FixedCopyKey = keyof typeof FIXED_COPY

const KEY_BY_TEXT = new Map<string, FixedCopyKey>(
  (Object.entries(FIXED_COPY) as Array<[FixedCopyKey, string]>).map(([key, text]) => [text, key]),
)

/** The catalog key for a sentence the core wrote as fixed copy, or null for composed text. */
export function fixedCopyKey(text: string): FixedCopyKey | null {
  return KEY_BY_TEXT.get(text) ?? null
}
