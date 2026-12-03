import { describe, expect, it } from 'vitest'
import {
  COLLECTION_NAME_MAX,
  addDocuments,
  collectionProgress,
  collectionsOf,
  createCollection,
  deleteCollection,
  documentsIn,
  findDuplicate,
  normalizeCollectionName,
  removeDocument,
  type Collection,
  type Membership,
} from '../src/reading/collections'

const AT = '2026-12-01T20:00:00.000Z'

function made(name: string, id = 'c1'): Collection {
  const result = createCollection([], { name, id, createdAt: AT })
  if (!result.ok) throw new Error(result.reason)
  return result.collection
}

describe('collections (SHE-002)', () => {
  it('a document can sit in three collections and is still one document', () => {
    let links: Membership[] = []
    for (const id of ['a', 'b', 'c']) links = addDocuments(links, id, ['doc-1'], AT)
    expect(collectionsOf(links, 'doc-1')).toEqual(['a', 'b', 'c'])
    expect(documentsIn(links, 'a')).toEqual(['doc-1'])
    expect(new Set(collectionsOf(links, 'doc-1')).size).toBe(3)
  })

  it('adding the same document twice keeps one link and its original time', () => {
    const once = addDocuments([], 'a', ['doc-1'], AT)
    const twice = addDocuments(once, 'a', ['doc-1'], '2026-12-02T09:00:00.000Z')
    expect(twice).toHaveLength(1)
    expect(twice[0]?.addedAt).toBe(AT)
  })

  it('removing from a collection keeps the document', () => {
    const links = addDocuments([], 'a', ['doc-1'], AT)
    expect(removeDocument(links, 'a', 'doc-1')).toEqual([])
    expect(removeDocument(links, 'b', 'doc-1')).toHaveLength(1)
  })

  it('deleting a collection keeps its documents by default, and only deletes them when asked', () => {
    const collections = [made('Thesis', 'c1')]
    const links = addDocuments(addDocuments([], 'c1', ['doc-1', 'doc-2'], AT), 'c2', ['doc-2'], AT)
    const kept = deleteCollection(collections, links, 'c1')
    expect(kept.collections).toEqual([])
    expect(kept.documentsToDelete).toEqual([])
    const dropped = deleteCollection(collections, links, 'c1', { deleteDocuments: true })
    // doc-2 is still in c2, so it survives even when the reader asked to delete the collection's documents.
    expect(dropped.documentsToDelete).toEqual(['doc-1'])
  })

  it('duplicate names are refused, and the existing collection is named', () => {
    const collections = [made('Thesis', 'c1')]
    const again = createCollection(collections, { name: '  thesis ', id: 'c2', createdAt: AT })
    expect(again).toMatchObject({ ok: false, reason: 'duplicate' })
    if (again.ok) return
    expect(again.existing?.id).toBe('c1')
    expect(findDuplicate(collections, 'THESIS')?.id).toBe('c1')
  })

  it('two Arabic spellings of one name collide through the shared fold', () => {
    const collections = [made('أطروحة', 'c1')]
    expect(normalizeCollectionName('اطروحة')).toBe(normalizeCollectionName('أطروحة'))
    expect(findDuplicate(collections, 'اطروحة')?.id).toBe('c1')
    // Ta marbuta stays distinct: the shared fold keeps it because folding it changes meaning.
    expect(normalizeCollectionName('اطروحه')).not.toBe(normalizeCollectionName('اطروحة'))
  })

  it('a name is cut at the limit and an empty one is refused', () => {
    const long = createCollection([], {
      name: 'x'.repeat(COLLECTION_NAME_MAX + 20),
      id: 'c1',
      createdAt: AT,
    })
    expect(long.ok).toBe(true)
    if (long.ok) expect(long.collection.name).toHaveLength(COLLECTION_NAME_MAX)
    expect(createCollection([], { name: '   ', id: 'c2', createdAt: AT })).toEqual({
      ok: false,
      reason: 'empty',
    })
  })

  it('a collection shows its count and the combined progress of its documents', () => {
    const links = addDocuments(addDocuments([], 'c1', ['doc-1'], AT), 'c1', ['doc-2'], AT)
    const progress = collectionProgress(links, 'c1', [
      { id: 'doc-1', percent: 100 },
      { id: 'doc-2', percent: 0 },
      { id: 'doc-3', percent: 50 },
    ])
    expect(progress).toEqual({ count: 2, percent: 50 })
    expect(collectionProgress(links, 'empty', [])).toEqual({ count: 0, percent: 0 })
  })
})
