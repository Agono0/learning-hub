/**
 * Deleting a reading item and what was made from it (spec 18/09 RDX-003).
 *
 * Deleting a book asks about three things separately: its annotations, the cards made from it and its literature
 * note. Keeping a card removes the source link and keeps the card, with a note that the source is gone, because a
 * card someone wrote is theirs and a delete elsewhere is not a reason to lose it. The three go to the trash together
 * and come back together. A remembered answer lasts for the session only, so the next delete is a fresh question
 * rather than a rule someone set once by accident.
 */

export type DeleteKind = 'annotations' | 'cards' | 'notes'
export type DeleteChoice = 'keep' | 'delete'

export const DELETE_KINDS: readonly DeleteKind[] = ['annotations', 'cards', 'notes']

export const TRASH_DAYS = 30

export interface DeleteCounts {
  annotations: number
  cards: number
  notes: number
}

export type DeleteChoices = Record<DeleteKind, DeleteChoice>

export interface DeletePlan {
  /** The three counts, shown before the choice. */
  counts: DeleteCounts
  choices: DeleteChoices
  /** A card kept while its source goes: the link is removed and the card says the source is gone. */
  detachCards: boolean
  /** Everything that goes to the trash, restored together. */
  trashed: DeleteKind[]
}

export function planDelete(counts: DeleteCounts, choices: DeleteChoices): DeletePlan {
  return {
    counts,
    choices,
    detachCards: choices.cards === 'keep' && counts.cards > 0,
    trashed: DELETE_KINDS.filter((kind) => choices[kind] === 'delete'),
  }
}

/** A remembered choice is per session; this is the whole of it, and it is discarded when the session ends. */
export interface SessionMemory {
  choice: DeleteChoices | null
}

export function emptyMemory(): SessionMemory {
  return { choice: null }
}

export function rememberChoice(
  memory: SessionMemory,
  plan: DeletePlan,
  remember: boolean,
): SessionMemory {
  return remember ? { choice: { ...plan.choices } } : memory
}

export function suggestedChoices(memory: SessionMemory): DeleteChoices | null {
  return memory.choice
}

/** Restoring from the trash brings back all three kinds together, whichever were chosen at delete time. */
export function restore(trashed: readonly DeleteKind[]): { restored: DeleteKind[] } {
  return { restored: [...trashed] }
}

export interface PurgeResult {
  purged: DeleteKind[]
  /** Cards that were kept at delete time survive a purge, with the source link already gone. */
  keptCards: boolean
}

/** Purging from the trash removes what was trashed and leaves the kept cards alone. */
export function purge(plan: DeletePlan): PurgeResult {
  return { purged: [...plan.trashed], keptCards: plan.detachCards }
}

export function trashNoteKey(): string {
  return 'l6.delete.trashNote'
}

/** The values the trash note names, so the number is not written into the sentence. */
export function trashNoteParams(): { days: number } {
  return { days: TRASH_DAYS }
}

export function sourceGoneNoteKey(): string {
  return 'l6.delete.sourceGone'
}
