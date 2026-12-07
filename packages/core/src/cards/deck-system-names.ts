/**
 * Decks the app creates for a studio, and the name a person reads for each one.
 *
 * A deck row stores an identifier, not a sentence: `name` is what a sync recognises and what the
 * unique index on `decks.name` keys on, so writing a display name into it puts English in the
 * learner's own data and makes two languages disagree about the same deck. The rows created by the
 * studio export routes therefore carry the id below, and every list that draws a deck name passes it
 * through `systemDeckNameKey` and the catalog before showing it.
 *
 * The display-name entries are not a second id: they are the rows already written before this
 * existed (`Self Explanation`, `Dual Coding`). They resolve to the same key, so an existing deck is
 * shown in the reader's language without a migration rewriting anyone's data.
 */
export const SYSTEM_DECK_NAMES = {
  'self-explanation': 'l7.decks.system.selfExplanation',
  'Self Explanation': 'l7.decks.system.selfExplanation',
  'dual-coding': 'l7.decks.system.dualCoding',
  'Dual Coding': 'l7.decks.system.dualCoding',
} as const

/** The catalog key a stored deck name is shown through, or null when it is the learner's own name. */
export function systemDeckNameKey(name: string): string | null {
  return Object.prototype.hasOwnProperty.call(SYSTEM_DECK_NAMES, name)
    ? SYSTEM_DECK_NAMES[name as keyof typeof SYSTEM_DECK_NAMES]
    : null
}
