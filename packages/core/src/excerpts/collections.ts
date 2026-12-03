/**
 * Quote collections (spec 18.44 QTA-002). Many to many, ordered by hand, exported as text.
 */

export interface Collection {
  id: string
  name: string
  /** Rule 2: manual order of excerpt ids. */
  order: readonly string[]
}

/** Rule 1: a quote can sit in several collections, so membership is a list of collection ids on the quote. */
export function addToCollection(
  collections: readonly Collection[],
  collectionId: string,
  excerptId: string,
): Collection[] {
  return collections.map((c) =>
    c.id === collectionId && !c.order.includes(excerptId)
      ? { ...c, order: [...c.order, excerptId] }
      : c,
  )
}

/** Rule 2: moving one entry leaves the others where they are. */
export function moveInCollection(
  collection: Collection,
  excerptId: string,
  toIndex: number,
): Collection {
  if (!collection.order.includes(excerptId)) return collection
  const rest = collection.order.filter((id) => id !== excerptId)
  const at = Math.max(0, Math.min(rest.length, toIndex))
  return { ...collection, order: [...rest.slice(0, at), excerptId, ...rest.slice(at)] }
}

export function renameCollection(collection: Collection, name: string): Collection {
  const trimmed = name.trim()
  // Rule 4: a collection with no name cannot be found again, so an empty rename keeps the old one.
  return trimmed === '' ? collection : { ...collection, name: trimmed }
}

/** Rule 4: deleting a collection never deletes the quotes themselves. */
export function deleteCollection(
  collections: readonly Collection[],
  collectionId: string,
): Collection[] {
  return collections.filter((c) => c.id !== collectionId)
}

/** Rule 5: counts shown beside every collection. */
export function collectionCounts(collections: readonly Collection[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const c of collections) out[c.id] = c.order.length
  return out
}

/** Rule 3: export one collection as text, in the order the reader arranged. */
export function collectionText(
  collection: Collection,
  texts: Readonly<Record<string, string>>,
): string {
  return collection.order
    .map((id) => texts[id])
    .filter((text): text is string => typeof text === 'string')
    .join('\n\n')
}
