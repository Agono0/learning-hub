import { describe, it, expect } from 'vitest'
import { CATALOGS } from '../src/i18n/index'
import {
  addToCollection,
  citationFor,
  collectionCounts,
  commentBlock,
  createCollection,
  createQuote,
  deleteCollection,
  exportQuotes,
  hasComment,
  lengthNote,
  markStale,
  moveInCollection,
  quoteHeading,
  reanchor,
  renameCollection,
  searchQuotes,
  setComment,
  sourceTarget,
  staleState,
  wordCount,
  type Quote,
  type QuoteCollection,
} from '../src/quote-tools'

const NOW = new Date('2026-12-02T10:00:00Z')
const source = { docId: 'doc-1', title: 'Spacing and retrieval', pageLabel: 'p. 12' }

const quote = (over: Partial<Quote> = {}): Quote => ({
  id: 'q1',
  text: 'Spacing is the gap between reviews',
  source: { ...source },
  collectionIds: [],
  tags: [],
  createdAt: NOW.toISOString(),
  ...over,
})

describe('QTA-001 create a quote from a selection', () => {
  it('stores the text, the source and a link target', () => {
    const made = createQuote({ text: 'exact words', source, now: NOW })
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(made.quote.text).toBe('exact words')
    expect(made.quote.source.pageLabel).toBe('p. 12')
    expect(sourceTarget(made.quote)).toEqual({ docId: 'doc-1', pageLabel: 'p. 12' })
    expect(quoteHeading(made.quote)).toBe('Spacing and retrieval')
  })

  it('refuses an empty selection, a source with no document, and 2001 characters', () => {
    const empty = createQuote({ text: '   ', source, now: NOW })
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.code).toBe('empty_selection')
    const noSource = createQuote({ text: 'words', source: { docId: '' }, now: NOW })
    expect(noSource.ok).toBe(false)
    if (!noSource.ok) expect(noSource.code).toBe('missing_source')
    expect(createQuote({ text: 'a'.repeat(2000), source, now: NOW }).ok).toBe(true)
    const over = createQuote({ text: 'a'.repeat(2001), source, now: NOW })
    expect(over.ok).toBe(false)
    if (!over.ok) expect(over.code).toBe('too_long')
  })
})

describe('QTA-002 collections', () => {
  it('is many to many, ordered by hand, and deleting one keeps the quotes', () => {
    let collection = createCollection('Spacing', NOW, 'c1')
    const other = createCollection('Sleep', NOW, 'c2')
    collection = addToCollection(collection, 'q1')
    collection = addToCollection(collection, 'q2')
    collection = addToCollection(collection, 'q1')
    expect(collection.quoteIds).toEqual(['q1', 'q2'])
    collection = moveInCollection(collection, 'q2', 0)
    expect(collection.quoteIds).toEqual(['q2', 'q1'])
    collection = renameCollection(collection, '  Spacing and gaps ')
    expect(collection.name).toBe('Spacing and gaps')

    const quotes = [
      quote({ id: 'q1', collectionIds: ['c1', 'c2'] }),
      quote({ id: 'q2', collectionIds: ['c1'] }),
    ]
    expect(collectionCounts([collection, other], quotes)).toEqual([
      { id: 'c1', name: 'Spacing and gaps', count: 2 },
      { id: 'c2', name: 'Sleep', count: 1 },
    ])
    const removed = deleteCollection([collection, other], quotes, 'c1')
    expect(removed.ok).toBe(true)
    if (!removed.ok) return
    expect(removed.collections).toHaveLength(1)
    expect(removed.quotes[0]!.collectionIds).toEqual(['c2'])
  })
})

describe('QTA-003 the comment, QTA-004 the length note', () => {
  it('keeps the comment apart and never touches the quoted words', () => {
    const withComment = setComment(quote(), '  this is the important part ')
    expect(withComment.text).toBe('Spacing is the gap between reviews')
    expect(withComment.comment).toBe('this is the important part')
    expect(hasComment(withComment)).toBe(true)
    expect(commentBlock(withComment).comment).toEqual({
      key: 'quotes.comment.label',
      params: { text: 'this is the important part' },
    })
    expect(setComment(withComment, '   ').comment).toBeUndefined()
  })

  it('notes a long quote only on export, and the reader can hide it', () => {
    const long = quote({ text: 'word '.repeat(301) })
    expect(wordCount(long.text)).toBe(301)
    expect(lengthNote(long, { onExport: true })?.params.words).toBe(301)
    expect(lengthNote(long, { onExport: false })).toBeNull()
    expect(lengthNote(long, { onExport: true, hidden: true })).toBeNull()
    expect(lengthNote(quote(), { onExport: true })).toBeNull()
  })
})

describe('QTA-005 citation, QTA-006 stale text', () => {
  it('cites what the source carries and marks what it does not', () => {
    const cited = citationFor(quote(), { author: 'Nunes', title: 'Spacing', year: '2019' })
    expect(cited.line).toBe('Nunes, 2019, Spacing, p. 12')
    expect(cited.missing).toEqual([])
    const partial = citationFor(quote({ source: { docId: 'd' } }), { title: 'Spacing' })
    expect(partial.line).toBe('Spacing')
    expect(partial.missing).toEqual(['author', 'year', 'pageLabel'])
    expect(citationFor(quote(), { title: 'Spacing' }, 'rich').line).toBe('*Spacing* *p. 12*')
  })

  it('flags a moved, changed or missing source and keeps the stored words', () => {
    const anchor = { version: 1, quote: quote().text, prefix: '', suffix: '', start: 10 }
    const anchored = quote({ source: { ...source, anchor } })
    expect(staleState(anchored, { text: anchored.text, start: 10 })).toBe('current')
    expect(staleState(anchored, { text: anchored.text, start: 40 })).toBe('moved')
    expect(staleState(anchored, { text: 'something else entirely', start: 10 })).toBe('changed')
    expect(staleState(anchored, null)).toBe('missing')
    const flagged = markStale(anchored, 'changed')
    expect(flagged.stale).toBe(true)
    expect(flagged.text).toBe(anchored.text)
    expect(markStale(flagged, 'current').stale).toBe(false)

    const doc = `intro ${anchored.text} outro`
    const fixed = reanchor(flagged, doc, { start: 6, end: 6 + anchored.text.length })
    expect(fixed.quote.text).toBe(anchored.text)
    expect(fixed.quote.source.anchor?.start).toBe(6)
    expect(fixed.quote.stale).toBe(false)
  })
})

describe('QTA-007 search, QTA-008 export', () => {
  it('combines filters and folds Arabic', () => {
    const quotes = [
      quote({ id: 'q1', tags: ['spacing'], collectionIds: ['c1'] }),
      quote({
        id: 'q2',
        text: 'أحمد في القاهرة',
        tags: ['سفر'],
        collectionIds: ['c2'],
        source: { docId: 'doc-2' },
      }),
      quote({
        id: 'q3',
        text: 'Sleep consolidates memory',
        comment: 'check the spacing study',
        stale: true,
      }),
    ]
    expect(searchQuotes(quotes, { query: 'احمد' }).hits.map((h) => h.id)).toEqual(['q2'])
    expect(searchQuotes(quotes, { collectionId: 'c1' }).count).toBe(1)
    expect(searchQuotes(quotes, { tag: 'سفر' }).hits[0]!.id).toBe('q2')
    expect(searchQuotes(quotes, { staleOnly: true }).hits[0]!.id).toBe('q3')
    const commentHit = searchQuotes(quotes, { query: 'spacing' })
    expect(commentHit.hits.map((h) => h.id)).toEqual(['q1', 'q3'])
    expect(commentHit.hits[1]!.inComment).toBe(true)
    expect(searchQuotes(quotes, { query: 'zzz' }).emptyKey).toBe('quotes.search.empty')
  })

  it('exports markdown in collection order without private tags', () => {
    const collection: QuoteCollection = {
      id: 'c1',
      name: 'Spacing and gaps',
      quoteIds: ['q2', 'q1'],
      createdAt: NOW.toISOString(),
    }
    const quotes = [
      quote({ id: 'q1', tags: ['spacing', 'private'], comment: 'my note' }),
      quote({ id: 'q2', text: 'Sleep consolidates memory', tags: [], collectionIds: ['c1'] }),
    ]
    const out = exportQuotes(quotes, collection, {
      markdown: true,
      includeComments: true,
      privateTags: ['private'],
    })
    expect(out.fileName).toBe('spacing-and-gaps.md')
    expect(out.text.indexOf('Sleep consolidates memory')).toBeLessThan(
      out.text.indexOf('Spacing is the gap'),
    )
    expect(out.text).toContain('my note')
    expect(out.text).not.toContain('private')
    expect(out.text).toContain('#spacing')
    expect(out.lengthNote).toBeNull()
    const plain = exportQuotes(quotes, null, {})
    expect(plain.fileName).toBe('quotes.txt')
    expect(plain.text.startsWith('"')).toBe(true)
  })
})

describe('quote message keys resolve in both locales', () => {
  it('every key the module can return has English and Arabic text', () => {
    const keys = [
      'quotes.comment.label',
      'quotes.length.long',
      'quotes.search.empty',
      'quotes.stale.changed',
      'quotes.stale.moved',
      'quotes.stale.missing',
      'quotes.collection.title',
      'quotes.collection.count',
      'quotes.export.from',
      'quotes.export.tags',
    ]
    for (const key of keys) {
      expect(CATALOGS.en[key], `en:${key}`).toBeTruthy()
      expect(CATALOGS.ar[key], `ar:${key}`).toBeTruthy()
    }
    expect(keys).toContain(searchQuotes([], { query: 'x' }).emptyKey)
  })
})
