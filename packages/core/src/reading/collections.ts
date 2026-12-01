/**
 * Collections, and one document in several (spec 18/16 SHE-002).
 *
 * A collection is a named group with an optional color and no nesting. A document can sit in any number of them
 * and is still one document in the all documents view, because a membership is a link and never a copy. Removing
 * a document from a collection removes the link; deleting a collection keeps its documents unless the reader says
 * otherwise, and that is the default because the other default loses work.
 *
 * Names are unique per person, compared after trimming and the shared Arabic fold (ARB-001), so two spellings of
 * the same name collide instead of quietly becoming two collections. The shared fold keeps ta marbuta distinct
 * because folding it changes meaning, and that decision is the platform's, not this module's.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export const COLLECTION_NAME_MAX = 60

export interface Collection {
  id: string
  name: string
  color: string | null
  createdAt: string
}

export interface Membership {
  collectionId: string
  documentId: string
  addedAt: string
}

export function normalizeCollectionName(raw: string): string {
  return normalizeArabic(raw.replace(/\s+/g, ' ').trim(), { lowercase: true })
}

/** The collection already using this name, if any. */
export function findDuplicate(collections: readonly Collection[], name: string): Collection | null {
  const wanted = normalizeCollectionName(name)
  if (wanted === '') return null
  return collections.find((c) => normalizeCollectionName(c.name) === wanted) ?? null
}

export type CreateResult =
  | { ok: true; collection: Collection; collections: Collection[] }
  | { ok: false; reason: 'empty' | 'duplicate'; existing?: Collection }

export function createCollection(
  collections: readonly Collection[],
  input: { name: string; color?: string | null; createdAt: string; id: string },
): CreateResult {
  const name = input.name.replace(/\s+/g, ' ').trim().slice(0, COLLECTION_NAME_MAX)
  if (name === '') return { ok: false, reason: 'empty' }
  const existing = findDuplicate(collections, name)
  if (existing !== null) return { ok: false, reason: 'duplicate', existing }
  const collection: Collection = {
    id: input.id,
    name,
    color: input.color ?? null,
    createdAt: input.createdAt,
  }
  return { ok: true, collection, collections: [...collections, collection] }
}

/** Add documents to a collection. A document already in it keeps its original added time. */
export function addDocuments(
  memberships: readonly Membership[],
  collectionId: string,
  documentIds: readonly string[],
  addedAt: string,
): Membership[] {
  const have = new Set(
    memberships.filter((m) => m.collectionId === collectionId).map((m) => m.documentId),
  )
  const added: Membership[] = []
  for (const documentId of documentIds) {
    if (have.has(documentId)) continue
    have.add(documentId)
    added.push({ collectionId, documentId, addedAt })
  }
  return [...memberships, ...added]
}

/** Remove the link, never the document. */
export function removeDocument(
  memberships: readonly Membership[],
  collectionId: string,
  documentId: string,
): Membership[] {
  return memberships.filter(
    (m) => !(m.collectionId === collectionId && m.documentId === documentId),
  )
}

export function documentsIn(memberships: readonly Membership[], collectionId: string): string[] {
  return memberships
    .filter((m) => m.collectionId === collectionId)
    .sort((a, b) => a.addedAt.localeCompare(b.addedAt) || a.documentId.localeCompare(b.documentId))
    .map((m) => m.documentId)
}

/** The collections a document is in, which is what makes it appear once in all documents. */
export function collectionsOf(memberships: readonly Membership[], documentId: string): string[] {
  return memberships.filter((m) => m.documentId === documentId).map((m) => m.collectionId)
}

export interface DeleteCollectionResult {
  collections: Collection[]
  memberships: Membership[]
  /** Documents the reader chose to delete with the collection. Empty by default. */
  documentsToDelete: string[]
}

/** Deleting a collection keeps its documents unless the reader chose to delete them too. */
export function deleteCollection(
  collections: readonly Collection[],
  memberships: readonly Membership[],
  collectionId: string,
  opts: { deleteDocuments?: boolean } = {},
): DeleteCollectionResult {
  const kept = memberships.filter((m) => m.collectionId !== collectionId)
  const inCollection = documentsIn(memberships, collectionId)
  const stillInAnother = new Set(kept.map((m) => m.documentId))
  return {
    collections: collections.filter((c) => c.id !== collectionId),
    memberships: kept,
    documentsToDelete:
      opts.deleteDocuments === true ? inCollection.filter((id) => !stillInAnother.has(id)) : [],
  }
}

export interface CollectionProgress {
  count: number
  /** Combined progress of the collection's documents, 0 to 100. */
  percent: number
}

export function collectionProgress(
  memberships: readonly Membership[],
  collectionId: string,
  docs: readonly { id: string; percent: number }[],
): CollectionProgress {
  const wanted = new Set(documentsIn(memberships, collectionId))
  const inside = docs.filter((d) => wanted.has(d.id))
  if (inside.length === 0) return { count: 0, percent: 0 }
  const total = inside.reduce((sum, d) => sum + Math.min(100, Math.max(0, d.percent)), 0)
  return { count: inside.length, percent: Math.round(total / inside.length) }
}
