/**
 * QTA-002: quotes grouped into collections, many to many, ordered by hand.
 */
import type { Quote, QuoteCollection, QuoteResult } from './types'

export function createCollection(name: string, now: Date, id?: string): QuoteCollection {
  return {
    id: id ?? `collection-${now.toISOString()}`,
    name: name.trim() || 'Untitled',
    quoteIds: [],
    createdAt: now.toISOString(),
  }
}

/** Add a quote to a collection once; the same quote twice is one membership. */
export function addToCollection(collection: QuoteCollection, quoteId: string): QuoteCollection {
  if (collection.quoteIds.includes(quoteId)) return collection
  return { ...collection, quoteIds: [...collection.quoteIds, quoteId] }
}

export function removeFromCollection(
  collection: QuoteCollection,
  quoteId: string,
): QuoteCollection {
  return { ...collection, quoteIds: collection.quoteIds.filter((id) => id !== quoteId) }
}

/** QTA-002 rule 2: moving by hand is a move, not a sort. */
export function moveInCollection(
  collection: QuoteCollection,
  quoteId: string,
  toIndex: number,
): QuoteCollection {
  const from = collection.quoteIds.indexOf(quoteId)
  if (from < 0) return collection
  const rest = collection.quoteIds.filter((id) => id !== quoteId)
  const at = Math.min(Math.max(Math.trunc(toIndex), 0), rest.length)
  return { ...collection, quoteIds: [...rest.slice(0, at), quoteId, ...rest.slice(at)] }
}

export function renameCollection(collection: QuoteCollection, name: string): QuoteCollection {
  const clean = name.trim()
  return clean ? { ...collection, name: clean } : collection
}

/** Deleting a collection keeps the quotes; only the grouping goes. */
export function deleteCollection(
  collections: QuoteCollection[],
  quotes: Quote[],
  collectionId: string,
): QuoteResult<{ collections: QuoteCollection[]; quotes: Quote[] }> {
  if (!collections.some((c) => c.id === collectionId))
    return { ok: false, code: 'missing_collection' }
  return {
    ok: true,
    collections: collections.filter((c) => c.id !== collectionId),
    quotes: quotes.map((q) => ({
      ...q,
      collectionIds: q.collectionIds.filter((id) => id !== collectionId),
    })),
  }
}

/** QTA-002 rule 5: the count a collection row shows. */
export function collectionCounts(
  collections: QuoteCollection[],
  quotes: Quote[],
): { id: string; name: string; count: number }[] {
  return collections.map((collection) => ({
    id: collection.id,
    name: collection.name,
    count: quotes.filter((q) => q.collectionIds.includes(collection.id)).length,
  }))
}
