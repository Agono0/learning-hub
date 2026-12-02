import { describe, it, expect } from 'vitest'
import { CATALOGS } from '../src/i18n/index'
import {
  buildOutline,
  countEntries,
  currentEntryId,
  entryAtPage,
  entryAtWord,
  expandPathTo,
  firstNoteIn,
  flattenOutline,
  guessOutline,
  headingSizes,
  noteCounts,
  nextSection,
  paneSide,
  previousSection,
  rememberPane,
  renameEntry,
  resetProgress,
  restorePane,
  searchOutline,
  sectionProgress,
  sectionsWithNotes,
  shouldSave,
  toggleExpanded,
  treeItemAttrs,
  visibleEntries,
  type OutlineEntry,
  type SourceNode,
  type TextLine,
} from '../src/outline'

const pdf: SourceNode[] = [
  { title: 'Introduction', page: 1 },
  {
    title: 'Methods',
    page: 4,
    children: [
      { title: 'Sampling', page: 5 },
      { title: 'Measures', page: 7 },
    ],
  },
  { title: 'Results', page: 12 },
]

describe('OTL-008 outline tests across formats', () => {
  it('parses a PDF outline, an EPUB nav document and a heading list', () => {
    const fromPdf = buildOutline({ pdf })
    expect(fromPdf.source).toBe('pdf')
    expect(fromPdf.entries.map((e) => e.title)).toEqual(['Introduction', 'Methods', 'Results'])
    expect(countEntries(fromPdf.entries)).toBe(5)

    const epub: SourceNode[] = [
      { title: 'Chapter 1', href: 'ch1.xhtml' },
      {
        title: 'Chapter 2',
        href: 'ch2.xhtml',
        children: [{ title: 'Part A', href: 'ch2.xhtml#a' }],
      },
    ]
    const fromEpub = buildOutline({ epub })
    expect(fromEpub.source).toBe('epub')
    expect(flattenOutline(fromEpub.entries)[1]!.href).toBe('ch2.xhtml')

    const fromHeadings = buildOutline({
      headings: [
        { text: 'Chapter 1', level: 1, wordStart: 0 },
        { text: 'Section 1.1', level: 2, wordStart: 200 },
        { text: 'Chapter 2', level: 1, wordStart: 900 },
      ],
    })
    expect(fromHeadings.source).toBe('headings')
    expect(fromHeadings.entries.map((e) => e.title)).toEqual(['Chapter 1', 'Chapter 2'])
    expect(fromHeadings.entries[0]!.children.map((e) => e.title)).toEqual(['Section 1.1'])
  })

  it('the PDF outline wins over the headings', () => {
    const outline = buildOutline({ pdf, headings: [{ text: 'Ignored', level: 1 }] })
    expect(outline.source).toBe('pdf')
    expect(outline.entries.map((e) => e.title)).not.toContain('Ignored')
  })

  it('a malformed outline drops what it cannot read and keeps the rest', () => {
    const outline = buildOutline({
      pdf: [{ title: '  ' }, { title: 'Kept', page: 2 }, { title: 'Also kept', page: -3 }],
    })
    expect(outline.dropped).toBe(1)
    expect(outline.entries.map((e) => e.title)).toEqual(['Kept', 'Also kept'])
    // A page of -3 is not a page; it clamps to the first one.
    expect(outline.entries[1]!.page).toBe(1)
  })

  it('a nested outline deeper than six levels clamps at six and keeps every entry', () => {
    let node: SourceNode = { title: 'level 9', page: 1 }
    for (let depth = 8; depth >= 1; depth -= 1)
      node = { title: `level ${depth}`, page: 1, children: [node] }
    const outline = buildOutline({ pdf: [node] })
    const flat = flattenOutline(outline.entries)
    expect(flat).toHaveLength(9)
    expect(Math.max(...flat.map((e) => e.depth))).toBe(6)
  })

  it('an empty document says so', () => {
    expect(buildOutline({}).emptyKey).toBe('outline.empty')
    expect(buildOutline({ headings: [] }).emptyKey).toBe('outline.empty')
  })

  it('navigation cases: the current section, previous and next, and the edges', () => {
    const outline = buildOutline({ pdf })
    expect(entryAtPage(outline.entries, 6)?.title).toBe('Sampling')
    expect(entryAtPage(outline.entries, 100)?.title).toBe('Results')
    expect(currentEntryId(outline.entries, { page: 12 })).toBe(entryAtPage(outline.entries, 12)!.id)

    const flat = flattenOutline(outline.entries)
    const first = flat[0]!
    const second = flat[1]!
    expect(nextSection(outline.entries, first.id).id).toBe(second.id)
    expect(previousSection(outline.entries, first.id).atEdge).toBe(true)
    expect(previousSection(outline.entries, first.id).announce.key).toBe('outline.jump.start')
    expect(nextSection(outline.entries, flat[flat.length - 1]!.id).atEdge).toBe(true)
    expect(nextSection(outline.entries, flat[flat.length - 1]!.id).announce.key).toBe(
      'outline.jump.end',
    )
    expect(nextSection([], null).atEdge).toBe(true)
  })
})

describe('OTL-002 pane state and the tree', () => {
  const outline = buildOutline({ pdf })
  const methods = outline.entries[1]!

  it('expands a path to a nested entry and remembers the state', () => {
    const sampling = methods.children[0]!
    expect(expandPathTo(outline.entries, sampling.id)).toEqual([methods.id])
    const state = toggleExpanded({ expanded: [] }, methods.id)
    expect(state.expanded).toEqual([methods.id])
    expect(toggleExpanded(state, methods.id).expanded).toEqual([])
    expect(visibleEntries(outline.entries, []).map((e) => e.title)).toEqual([
      'Introduction',
      'Methods',
      'Results',
    ])
    expect(visibleEntries(outline.entries, [methods.id])).toHaveLength(5)
  })

  it('the pane state round trips and a corrupt state is refused', () => {
    const json = rememberPane({ expanded: [methods.id], selectedId: methods.id, scrollTop: 120 })
    expect(restorePane(json)).toEqual({
      expanded: [methods.id],
      selectedId: methods.id,
      scrollTop: 120,
    })
    expect(restorePane('not json')).toBeNull()
    expect(restorePane(JSON.stringify({ version: 99, expanded: [] }))).toBeNull()
  })

  it('tree roles carry the level, the selection and whether a section is open', () => {
    expect(treeItemAttrs(methods, { expanded: true, selected: false })).toEqual({
      role: 'treeitem',
      'aria-level': 1,
      'aria-selected': false,
      'aria-expanded': true,
    })
    // A child is one level deeper, and that is what the screen reader announces.
    expect(
      treeItemAttrs(methods.children[0]!, { expanded: false, selected: false })['aria-level'],
    ).toBe(2)
    expect(
      treeItemAttrs(outline.entries[0]!, { expanded: false, selected: true }),
    ).not.toHaveProperty('aria-expanded')
  })

  it('the pane mirrors to the other side in a right to left document', () => {
    expect(paneSide('ltr')).toBe('left')
    expect(paneSide('rtl')).toBe('right')
  })
})

describe('OTL-003 search within the outline', () => {
  const entries: OutlineEntry[] = buildOutline({
    headings: [
      { text: 'أحمد في القاهرة', level: 1, wordStart: 0 },
      { text: 'Chapter on sampling', level: 1, wordStart: 100 },
      { text: 'Sampling again', level: 2, wordStart: 200 },
    ],
  }).entries

  it('folds Arabic and highlights the hit on the original title', () => {
    const result = searchOutline(entries, 'احمد')
    expect(result.count).toBe(1)
    expect(result.matches[0]!.title).toBe('أحمد في القاهرة')
    expect(result.matches[0]!.ranges).toEqual([[0, 4]])
  })

  it('reports the path and the count, and says when nothing matches', () => {
    const result = searchOutline(entries, 'sampling')
    expect(result.count).toBe(2)
    expect(result.matches[1]!.path).toEqual(['Chapter on sampling'])
    expect(searchOutline(entries, 'nothing like this').emptyKey).toBe('outline.search.empty')
    expect(searchOutline(entries, '').count).toBe(3)
  })
})

describe('OTL-004 a guessed outline is labelled as a guess', () => {
  const lines: TextLine[] = [
    { text: 'The Book Title', fontSize: 24, page: 1, wordStart: 0 },
    { text: 'body text here', fontSize: 12, page: 1, wordStart: 3 },
    { text: 'A Chapter', fontSize: 18, page: 2, wordStart: 40 },
    { text: 'more body text', fontSize: 12, page: 2, wordStart: 42 },
    { text: 'A Section', fontSize: 14, page: 3, wordStart: 80 },
  ]

  it('guesses levels from type sizes and marks every entry', () => {
    expect(headingSizes(lines)).toEqual([24, 18, 14])
    const outline = guessOutline(lines)
    expect(outline.source).toBe('guessed')
    expect(outline.guessed).toBe(true)
    // A 24 point title is the top level, so the 18 point chapter hangs under it
    // and the 14 point section under the chapter.
    expect(outline.entries.map((e) => e.title)).toEqual(['The Book Title'])
    expect(outline.entries[0]!.children.map((e) => e.title)).toEqual(['A Chapter'])
    expect(outline.entries[0]!.children[0]!.children.map((e) => e.title)).toEqual(['A Section'])
    expect(flattenOutline(outline.entries).every((e) => e.guessed === true)).toBe(true)
  })

  it('an untouched guess is local, a renamed one is kept', () => {
    const outline = guessOutline(lines)
    expect(shouldSave(outline)).toBe(false)
    const renamed = renameEntry(outline, outline.entries[0]!.id, 'My title')
    expect(renamed.entries[0]!.title).toBe('My title')
    expect(renamed.entries[0]!.guessed).toBe(false)
    expect(renamed.guessed).toBe(true)
    const allRenamed = flattenOutline(renamed.entries).reduce(
      (acc, entry) => renameEntry(acc, entry.id, `kept ${entry.depth}`),
      renamed,
    )
    expect(allRenamed.guessed).toBe(false)
    expect(shouldSave(allRenamed)).toBe(true)
  })

  it('the guess can be switched off', () => {
    expect(guessOutline(lines, { enabled: false }).emptyKey).toBe('outline.empty')
    expect(guessOutline(lines, { enabled: false }).entries).toHaveLength(0)
  })
})

describe('OTL-005 notes beside the outline and OTL-006 progress', () => {
  const outline = buildOutline({
    headings: [
      { text: 'One', level: 1, wordStart: 0 },
      { text: 'Two', level: 1, wordStart: 100 },
      { text: 'Three', level: 1, wordStart: 200 },
    ],
  })
  const ids = outline.entries.map((e) => e.id)

  it('counts notes into the section they fall in', () => {
    const counts = noteCounts(outline.entries, [
      { id: 'n1', word: 10 },
      { id: 'n2', word: 20 },
      { id: 'n3', word: 150 },
    ])
    expect(counts.map((c) => c.count)).toEqual([2, 1, 0])
    expect(sectionsWithNotes(counts).map((c) => c.id)).toEqual([ids[0], ids[1]])
    expect(firstNoteIn(counts, ids[1]!)).toBe('n3')
    expect(firstNoteIn(counts, ids[2]!)).toBeNull()
  })

  it('a section with a huge number of notes caps and says so', () => {
    const many = Array.from({ length: 501 }, (_, i) => ({ id: `n${i}`, word: 1 }))
    const counts = noteCounts([outline.entries[0]!], many)
    expect(counts[0]!.count).toBe(500)
    expect(counts[0]!.capped).toBe(true)
  })

  it('section progress is a share of the section, and it can be hidden or reset', () => {
    const progress = sectionProgress(outline.entries, 50)
    expect(progress?.map((p) => p.percent)).toEqual([50, 0, 0])
    expect(sectionProgress(outline.entries, 250)?.map((p) => p.percent)).toEqual([100, 100, 100])
    expect(sectionProgress(outline.entries, 50, { hidden: true })).toBeNull()
    expect(sectionProgress(outline.entries, 50, { kind: 'ink' })).toBeNull()
    expect(resetProgress(outline.entries).every((p) => p.percent === 0)).toBe(true)
    // A position that is not a number is the start, not NaN in every bar.
    expect(sectionProgress(outline.entries, Number.NaN)?.map((p) => p.percent)).toEqual([0, 0, 0])
  })
})

describe('outline message keys resolve in both locales', () => {
  it('every key the module can return has English and Arabic text', () => {
    const keys = [
      'outline.empty',
      'outline.guessed',
      'outline.truncated',
      'outline.pane.title',
      'outline.pane.expand',
      'outline.pane.collapse',
      'outline.search.empty',
      'outline.search.count',
      'outline.notes.count',
      'outline.notes.none',
      'outline.notes.title',
      'outline.progress.label',
      'outline.progress.hidden',
      'outline.jump.next',
      'outline.jump.previous',
      'outline.jump.start',
      'outline.jump.end',
      'outline.jump.section',
    ]
    for (const key of keys) {
      expect(CATALOGS.en[key], `en:${key}`).toBeTruthy()
      expect(CATALOGS.ar[key], `ar:${key}`).toBeTruthy()
    }
    expect(keys).toContain(buildOutline({}).emptyKey)
  })
})
