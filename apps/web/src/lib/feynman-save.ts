/**
 * Which deck a suggested teach-back card is saved into.
 *
 * The page used to save into `decks[0]`, falling back to deck id 1 when the deck list had not loaded.
 * A failed read therefore did not draw an empty picker - it wrote the person's card into deck 1, a deck
 * they never chose, and the row said "Added!". A card in the wrong deck is not recoverable by anyone
 * who was not watching, so the answer when no deck can be chosen is to save nothing and say why.
 */
export function deckForSave(
  chosen: number | '',
  decks: readonly { id: number }[] | undefined,
): number | null {
  if (typeof chosen === 'number') return chosen
  return decks?.[0]?.id ?? null
}
