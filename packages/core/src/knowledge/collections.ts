/**
 * Manual collections (spec 05.39 KNW-520): the rules a collection obeys,
 * kept out of the repository so the API, the UI and the tests share one copy.
 *
 * A collection is a named, ordered, hand-picked list of note ids. It never
 * changes a note and deleting one never deletes a note (rule 6). Names are
 * unique per owner, compared case-folded and whitespace-collapsed, so
 * "Reading" and " reading " are the same list (rule 1). A list holds at most
 * 2000 notes (rule 2) and a description of at most 300 characters (rule 7).
 */

export const COLLECTION_LIMITS = {
  /** Rule 1: 1 to 80 characters. */
  nameMax: 80,
  /** Rule 7: the description cap. */
  descriptionMax: 300,
  /** Rule 2: notes per collection. */
  itemsMax: 2000,
  /** KNW-523 rule 4: chips shown on a note before the count takes over. */
  chipsShown: 3,
} as const

/** The uniqueness key for a name: trimmed, whitespace-collapsed, case-folded. */
export function collectionNameKey(name: string): string {
  return name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
}

export type CollectionNameProblem = { code: 'empty_name' | 'name_too_long' }

/** Rule 1: a name is 1 to 80 characters once trimmed. */
export function validateCollectionName(name: string): CollectionNameProblem | null {
  const trimmed = name.trim()
  if (trimmed.length === 0) return { code: 'empty_name' }
  if ([...trimmed].length > COLLECTION_LIMITS.nameMax) return { code: 'name_too_long' }
  return null
}

/** Rule 7: a description is at most 300 characters; empty means none. */
export function validateCollectionDescription(
  description: string | null | undefined,
): { code: 'description_too_long' } | null {
  if (!description) return null
  return [...description].length > COLLECTION_LIMITS.descriptionMax
    ? { code: 'description_too_long' }
    : null
}

/** Rule 2: the item cap, counted over live rows only. */
export function collectionIsFull(liveItemCount: number): boolean {
  return liveItemCount >= COLLECTION_LIMITS.itemsMax
}

export interface Positioned {
  position: string
}

/** Items in the order the person arranged them (fractional positions, rule 3). */
export function orderByPosition<T extends Positioned>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))
}
