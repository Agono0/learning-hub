import { describe, expect, it } from 'vitest'
import { en as enS6b } from '../src/i18n/catalogs/lanes/s6b-search-library'
import { ar as arS6b } from '../src/i18n/catalogs/lanes/s6b-search-library.ar'
import { createSourceRegistry } from '../src/search/source-hook'
import {
  resolveIndexState,
  runLibrarySearch,
  type LibrarySearchDeps,
} from '../src/search/library-run'
import { parseLibraryQuery } from '../src/search/query'
import {
  RANK_ORDER,
  matchRanges,
  searchAttachments,
  searchDocuments,
  searchHighlights,
  searchInk,
  splitAttachmentRow,
  termsOf,
  type DocumentRow,
  type HighlightRow,
} from '../src/search/unified'
import { placeholders } from '../../../scripts/i18n-placeholders.mjs'

const doc = (over: Partial<DocumentRow>): DocumentRow => ({
  id: '1',
  title: 'Untitled',
  author: null,
  body: '',
  kind: 'article',
  addedAt: '2026-11-01T00:00:00.000Z',
  ...over,
})

const hl = (over: Partial<HighlightRow>): HighlightRow => ({
  id: '1',
  documentId: '1',
  documentTitle: 'Memory',
  documentKind: 'article',
  text: '',
  note: null,
  triaged: 1,
  createdAt: '2026-11-02T00:00:00.000Z',
  ...over,
})

function deps(over: Partial<LibrarySearchDeps> = {}): LibrarySearchDeps {
  let clock = 0
  return {
    now: () => clock++,
    indexState: 'ready',
    documents: () => [],
    highlights: () => [],
    ink: () => [],
    inkPagesUnrecognized: () => 0,
    attachments: () => [],
    extras: [],
    ...over,
  }
}

describe('folding and ranges', () => {
  it('marks a match on the reader spelling, through the shared Arabic fold', () => {
    const text = 'قَرَأتُ الكِتَابَ أمس'
    const ranges = matchRanges(text, termsOf(parseLibraryQuery('الكتاب')))
    expect(ranges).toHaveLength(1)
    expect(text.slice(ranges[0]!.start, ranges[0]!.end)).toBe('الكِتَابَ')
  })

  it('matches whole words, and a prefix only with a trailing star', () => {
    expect(matchRanges('neuralgia and neural', termsOf(parseLibraryQuery('neural')))).toEqual([
      { start: 14, end: 20 },
    ])
    expect(matchRanges('neuralgia', termsOf(parseLibraryQuery('neural*')))).toEqual([
      { start: 0, end: 9 },
    ])
  })

  it('does not fold digits unless asked', () => {
    const q = parseLibraryQuery('2020')
    expect(matchRanges('عام ٢٠٢٠', termsOf(q))).toEqual([])
    expect(
      matchRanges('عام ٢٠٢٠', termsOf(q, { foldDigits: true }), { foldDigits: true }),
    ).toHaveLength(1)
  })
})

describe('documents', () => {
  const docs = [
    doc({ id: 'b', title: 'Notes', body: 'a chapter on memory palaces' }),
    doc({ id: 'a', title: 'Memory', body: 'x' }),
    doc({ id: 'c', title: 'Other', author: 'Memory Moore', body: 'x' }),
  ]

  it('ranks title over author over body and names the matched field', () => {
    const hits = searchDocuments(parseLibraryQuery('memory'), docs)
    expect(hits.map((h) => [h.id, h.matchedField])).toEqual([
      ['a', 'title'],
      ['c', 'author'],
      ['b', 'body'],
    ])
    expect(RANK_ORDER.indexOf('title')).toBeLessThan(RANK_ORDER.indexOf('author'))
  })

  it('applies kind, title, date and exclusion filters', () => {
    const q = (text: string) =>
      searchDocuments(parseLibraryQuery(text), [
        doc({ id: '1', title: 'Memory', kind: 'pdf', addedAt: '2026-10-01' }),
        doc({ id: '2', title: 'Memory', kind: 'epub', addedAt: '2026-12-01' }),
      ]).map((h) => h.id)
    expect(q('memory kind:pdf')).toEqual(['1'])
    expect(q('memory after:2026-11-01')).toEqual(['2'])
    expect(q('memory before:2026-11-01')).toEqual(['1'])
    expect(q('memory -epub')).toEqual(['1', '2'])
  })

  it('treats title: alone as a title search', () => {
    const hits = searchDocuments(parseLibraryQuery('title:"memory"'), docs)
    expect(hits.map((h) => h.id)).toEqual(['a'])
  })
})

describe('highlights, notes and their triage state', () => {
  const rows = [
    hl({ id: '1', text: 'spaced repetition works', triaged: 0 }),
    hl({ id: '2', text: 'spaced repetition is old', triaged: 1, note: 'my repetition note' }),
    hl({ id: '3', text: 'spaced repetition thrown away', triaged: 2 }),
  ]
  const ids = (state: 'all' | 'new' | 'kept' | 'discarded') =>
    searchHighlights(parseLibraryQuery('repetition'), rows, state).highlights.map((h) => h.id)

  it('keeps discarded highlights out of the default and findable by filter', () => {
    expect(ids('all').sort()).toEqual(['1', '2'])
    expect(ids('new')).toEqual(['1'])
    expect(ids('kept')).toEqual(['2'])
    expect(ids('discarded')).toEqual(['3'])
  })

  it('finds an annotation by its own text and says only kept anchored highlights feed review', () => {
    const found = searchHighlights(parseLibraryQuery('note'), rows, 'all')
    expect(found.annotations.map((a) => a.id)).toEqual(['2'])
    const kept = searchHighlights(parseLibraryQuery('old'), rows, 'all').highlights[0]!
    expect(kept.feedsReview).toBe(true)
  })
})

describe('ink and attachments', () => {
  it('finds recognized handwriting with its confidence band and notebook page', () => {
    const hits = searchInk(parseLibraryQuery('derivative'), [
      {
        pageId: 'page:n:0',
        ownerType: 'page',
        ownerId: 'n',
        pageNo: 0,
        title: 'n',
        text: 'the derivative',
        confidence: 0.8,
      },
    ])
    expect(hits[0]).toMatchObject({ kind: 'ink', recognized: true, band: 'medium', page: 0 })
  })

  it('names page, block and file, and splits a row into its files', () => {
    const row = {
      pageId: 'p1',
      pageTitle: 'Week 3',
      blockId: 'b9',
      text: 'a.txt\nthe osmosis lecture\n\nb.txt\nnothing here',
    }
    expect(splitAttachmentRow(row.text).map((f) => f.fileName)).toEqual(['a.txt', 'b.txt'])
    const hits = searchAttachments(parseLibraryQuery('osmosis'), [row])
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({
      kind: 'attachment',
      title: 'Week 3',
      blockId: 'b9',
      fileName: 'a.txt',
    })
    expect(hits[0]!.snippet.ranges).toHaveLength(1)
  })
})

describe('the run and its states', () => {
  it('is idle and too-short before it reads anything', () => {
    let read = 0
    const d = deps({ documents: () => (read++, []) })
    expect(runLibrarySearch({ text: '  ' }, d).state).toBe('idle')
    expect(runLibrarySearch({ text: 'ab' }, d).state).toBe('too-short')
    expect(read).toBe(0)
  })

  it('reports a kind the caller cannot search as not searched, and never reads it', () => {
    let inkRead = 0
    const d = deps({
      ink: () => (inkRead++, []),
      documents: () => [doc({ title: 'Memory palace' })],
    })
    const r = runLibrarySearch(
      { text: 'memory', kinds: ['document', 'ink'], skippedKinds: ['ink'] },
      d,
    )
    expect(inkRead).toBe(0)
    expect(r.skippedKinds).toEqual(['ink'])
    // The count line under ink results would claim handwriting was read; it was not.
    expect(r.inkCountLineKey).toBeNull()
    expect(r.groups.map((g) => g.kind)).toEqual(['document'])
    // A query too short to read still names the kind as not searched.
    expect(runLibrarySearch({ text: '', skippedKinds: ['ink'] }, d).skippedKinds).toEqual(['ink'])
  })

  it('answers no-match with its two actions, apart from the other states', () => {
    const r = runLibrarySearch(
      { text: 'zzzz' },
      deps({ documents: () => [doc({ title: 'Memory' })] }),
    )
    expect(r.state).toBe('no-match')
    expect(r.actions).toEqual(['l6.search.action.titlesOnly', 'l6.search.action.insideDocument'])
    expect(r.pendingKinds).toEqual([])
  })

  it('says the index is not built, keeps the results it has and names the kind it skipped', () => {
    const r = runLibrarySearch(
      { text: 'memory' },
      deps({
        indexState: 'missing',
        documents: () => [doc({ title: 'Memory' })],
        attachments: () => {
          throw new Error('must not read an unbuilt index')
        },
      }),
    )
    expect(r.state).toBe('building')
    expect(r.skippedKinds).toEqual(['attachment'])
    expect(r.matched).toBe(1)
  })

  it('times out with what arrived and the kinds that did not finish', () => {
    let t = 0
    const r = runLibrarySearch(
      { text: 'memory', budgetMs: 10 },
      deps({
        now: () => t,
        documents: () => {
          t += 50
          return [doc({ title: 'Memory' })]
        },
      }),
    )
    expect(r.state).toBe('timeout')
    expect(r.groups.map((g) => g.kind)).toEqual(['document'])
    expect(r.pendingKinds).toEqual(['highlight', 'annotation', 'ink', 'attachment'])
  })

  it('reports a kind that threw as partial instead of dropping it', () => {
    const r = runLibrarySearch(
      { text: 'memory' },
      deps({
        documents: () => [doc({ title: 'Memory' })],
        ink: () => {
          throw new Error('x')
        },
      }),
    )
    expect(r.state).toBe('partial')
    expect(r.pendingKinds).toEqual(['ink'])
  })

  it('caps each kind and says how many matched', () => {
    const many = Array.from({ length: 30 }, (_, i) => doc({ id: String(i), title: `Memory ${i}` }))
    const r = runLibrarySearch(
      { text: 'memory', perKindLimit: 10 },
      deps({ documents: () => many }),
    )
    expect(r.groups[0]).toMatchObject({ matched: 30, truncated: true })
    expect(r.groups[0]!.hits).toHaveLength(10)
    expect(r.truncated).toBe(true)
    expect(r.shown).toBe(10)
  })

  it('names unrecognized ink pages in the count line, never hiding them', () => {
    const r = runLibrarySearch({ text: 'memory' }, deps({ inkPagesUnrecognized: () => 3 }))
    expect(r.inkCountLineKey).toBe('s6b.search.ink.countLine')
    expect(r.inkUnrecognized).toBe(3)
  })

  it('resolves the index state from evidence', () => {
    expect(resolveIndexState(null)).toBe('ready')
    expect(resolveIndexState({ pageCount: 0, rebuildRequired: true, indexedPages: 0 })).toBe(
      'ready',
    )
    expect(resolveIndexState({ pageCount: 4, rebuildRequired: true, indexedPages: 0 })).toBe(
      'missing',
    )
    expect(resolveIndexState({ pageCount: 4, rebuildRequired: true, indexedPages: 2 })).toBe(
      'building',
    )
    expect(resolveIndexState({ pageCount: 4, rebuildRequired: false, indexedPages: 2 })).toBe(
      'ready',
    )
  })
})

describe('the extra source hook', () => {
  it('lets a provider add a kind that is searched like the built-ins', () => {
    const registry = createSourceRegistry()
    expect(
      registry.register({
        id: 'pen-ocr',
        labelKey: 'x.label',
        collect: () => [{ id: 'r1', documentId: 'd', title: 'Pen page', text: 'osmosis in ink' }],
      }),
    ).toEqual({ ok: true })
    const r = runLibrarySearch({ text: 'osmosis' }, deps({ extras: registry.providers() }))
    expect(r.groups.map((g) => g.kind)).toEqual(['ext:pen-ocr'])
    expect(r.groups[0]!.labelKey).toBe('x.label')
  })

  it('refuses a bad or duplicate id', () => {
    const registry = createSourceRegistry()
    const p = { id: 'ok-id', labelKey: 'k', collect: () => [] }
    expect(registry.register({ ...p, id: 'Bad Id' })).toEqual({ ok: false, reason: 'bad-id' })
    expect(registry.register(p).ok).toBe(true)
    expect(registry.register(p)).toEqual({ ok: false, reason: 'duplicate' })
    expect(registry.unregister('ok-id')).toBe(true)
  })
})

describe('the slice catalog', () => {
  it('has the same keys in English and Arabic, with the same placeholders', () => {
    expect(Object.keys(arS6b).sort()).toEqual(Object.keys(enS6b).sort())
    const holes = placeholders
    for (const key of Object.keys(enS6b)) expect(holes(arS6b[key]!)).toEqual(holes(enS6b[key]!))
  })
})
