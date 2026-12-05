/**
 * Who can hear a voice note (COL-692). Copies and share links carry no notes by default.
 */

export interface VoiceNoteRecord {
  id: string
  authorId: string
  cardId: string
  deckId: string
  bytes: number
}

/** Guests cannot hear notes. Every other member role with read access can. */
const HEAR_ROLES = new Set(['viewer', 'commenter', 'editor', 'owner'])

export function canHear(role: string): boolean {
  return HEAR_ROLES.has(role)
}

export function canDelete(input: { actorId: string; actorRole: string; authorId: string }): boolean {
  if (input.actorId === input.authorId) return true
  return input.actorRole === 'editor' || input.actorRole === 'owner'
}

/** A copy of a deck starts with no voice notes; notes stay with the original. */
export function notesForDeckCopy(_notes: readonly VoiceNoteRecord[]): VoiceNoteRecord[] {
  return []
}

/** A share link carries notes only when the owner has chosen to include them. */
export function notesForShareLink(
  notes: readonly VoiceNoteRecord[],
  ownerIncludesNotes: boolean,
): VoiceNoteRecord[] {
  return ownerIncludesNotes ? [...notes] : []
}
