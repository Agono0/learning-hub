/**
 * Whether a deck may leave as a file (spec 10.104 PRK-002, mirroring spec 38's export permissions).
 *
 * One rule, read by the export API and the print view: if the data may not leave, the paper may not
 * either. Only an explicit refusal blocks; a deck with no opinion exports, because a learner's own
 * cards are theirs to print and share.
 */
export interface DeckExportPolicy {
  exportable?: boolean | null
}

export function mayExportDeck(deck: DeckExportPolicy): boolean {
  return deck.exportable !== false
}

export const DECK_EXPORT_REFUSED =
  'This deck does not allow export, so it cannot be shared as a file'
