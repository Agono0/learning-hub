/** The PDF reader model: position, render order, text layer, search, outline (spec 18/02 PDF-001..005). */
import { describe, expect, it } from 'vitest'
import {
  LARGE_FILE_BYTES,
  ZOOM_STEPS,
  clampPosition,
  isLargeFile,
  pagePlaceholder,
  positionFromScroll,
  progressPercent,
  renderOrder,
  scrollOffset,
  stepZoom,
  thumbnailRange,
} from '../src/pdf/document'
import {
  detectColumns,
  hasPresentationForms,
  isRightToLeft,
  pageHasText,
  pageText,
  readingOrder,
  selectionText,
  textConfidence,
  textLayerState,
  toLogicalOrder,
  type PdfWord,
} from '../src/pdf/text'
import {
  emptyResultLabel,
  foldForSearch,
  matchCounter,
  nextMatch,
  searchPages,
} from '../src/pdf/search'
import {
  bookmarkLabel,
  flattenOutline,
  isBookmarkSearchable,
  matchBookmarks,
  sortBookmarks,
  type Bookmark,
  type OutlineNode,
} from '../src/pdf/outline'
import { copy } from './support/copy'

const word = (text: string, x: number, y: number, w = 0.1, h = 0.02): PdfWord => ({
  text,
  x,
  y,
  w,
  h,
})

describe('position and zoom', () => {
  it('clamps a position into the document', () => {
    expect(clampPosition({ page: 0, fraction: -1 }, 10)).toEqual({ page: 1, fraction: 0 })
    expect(clampPosition({ page: 99, fraction: 2 }, 10)).toEqual({ page: 10, fraction: 1 })
    expect(clampPosition({ page: 3.7, fraction: Number.NaN }, 10)).toEqual({ page: 3, fraction: 0 })
  })

  it('round trips a scroll offset through a position', () => {
    expect(scrollOffset({ page: 1, fraction: 0 })).toBe(0)
    expect(scrollOffset({ page: 12, fraction: 0.4 })).toBeCloseTo(11.4)
    const round = positionFromScroll(11.4, 100)
    expect(round.page).toBe(12)
    expect(round.fraction).toBeCloseTo(0.4)
    expect(positionFromScroll(-5, 100)).toEqual({ page: 1, fraction: 0 })
  })

  it('keeps the same position across a zoom change, because zoom changes pixels only', () => {
    const p = { page: 7, fraction: 0.25 }
    expect(clampPosition(p, 50)).toEqual(p)
    expect(stepZoom(100, 1)).toBe(125)
    expect(stepZoom('fit-width', -1)).toBe('fit-width')
    expect(stepZoom(200, 1)).toBe(200)
    expect(ZOOM_STEPS).toContain('fit-page')
  })

  it('renders the visible page first and its neighbours after', () => {
    expect(renderOrder(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(renderOrder(3, 7).slice(0, 3)).toEqual([3, 4, 2])
    expect(renderOrder(500, 1000).slice(0, 5)).toEqual([500, 501, 499, 502, 498])
    // A thousand page document renders what the reader can see plus a bounded margin, not the whole file.
    expect(renderOrder(1, 1000)).toHaveLength(22)
  })

  it('gives thumbnails only the visible range plus the margin', () => {
    const range = thumbnailRange(500, 505, 1000)
    expect(range[0]).toBe(480)
    expect(range[range.length - 1]).toBe(525)
    expect(thumbnailRange(1, 3, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('warns about a large file and shows a placeholder for a page it cannot draw', () => {
    expect(isLargeFile(LARGE_FILE_BYTES - 1)).toBe(false)
    expect(isLargeFile(LARGE_FILE_BYTES)).toBe(true)
    expect(pagePlaceholder(4)).toEqual({ page: 4, reason: 'unavailable' })
  })

  it('reports progress as a whole percent', () => {
    expect(progressPercent({ page: 1, fraction: 0 }, 100)).toBe(1)
    expect(progressPercent({ page: 50, fraction: 0 }, 100)).toBe(50)
    expect(progressPercent({ page: 100, fraction: 1 }, 100)).toBe(100)
  })
})

describe('text layer', () => {
  it('knows when a page has no text at all', () => {
    expect(pageHasText([])).toBe(false)
    expect(pageHasText([word('   ', 0.1, 0.1)])).toBe(false)
    expect(pageHasText([word('hello', 0.1, 0.1)])).toBe(true)
    expect(textLayerState([])).toBe('image-only')
  })

  it('reads a single column top to bottom', () => {
    const words = [word('second', 0.1, 0.3), word('first', 0.1, 0.1)]
    expect(detectColumns(words)).toBe(1)
    expect(pageText(readingOrder(words))).toBe('first second')
  })

  it('reads a two column page down the first column, then the second', () => {
    const words = [
      word('right-top', 0.6, 0.1),
      word('left-top', 0.1, 0.1),
      word('right-bottom', 0.6, 0.3),
      word('left-bottom', 0.1, 0.3),
    ]
    expect(detectColumns(words)).toBe(2)
    expect(pageText(readingOrder(words))).toBe('left-top left-bottom right-top right-bottom')
  })

  it('treats a page with a word across the middle as one column', () => {
    const words = [
      word('left', 0.05, 0.1),
      word('left2', 0.05, 0.2),
      word('right', 0.7, 0.1),
      word('right2', 0.7, 0.2),
      word('wide', 0.3, 0.4, 0.4),
    ]
    expect(detectColumns(words)).toBe(1)
  })

  it('selects a range in reading order', () => {
    const words = [word('a', 0.1, 0.1), word('b', 0.2, 0.1), word('c', 0.1, 0.2)]
    expect(selectionText(words, 0, 1)).toBe('a b')
    expect(selectionText(words, 2, 0)).toBe('a b c')
  })

  it('flags a layer that extracts as garbage', () => {
    expect(textConfidence('Reading is a conversation.')).toBe(1)
    expect(textConfidence('\u0001\u0002\ufffd\ufffd')).toBe(0)
    expect(textLayerState([word('fine words here', 0.1, 0.1)])).toBe('text')
    expect(textLayerState([word('\ufffd\ufffd\u0001', 0.1, 0.1)])).toBe('unreliable')
  })

  it('puts Arabic presentation forms back in logical order', () => {
    const forms = '\uFEDF\uFEE0'
    expect(hasPresentationForms(forms)).toBe(true)
    expect(toLogicalOrder(forms)).toBe('\uFEE0\uFEDF')
    expect(isRightToLeft('مرحبا')).toBe(true)
    expect(isRightToLeft('hello')).toBe(false)
    expect(toLogicalOrder('plain')).toBe('plain')
  })
})

describe('search', () => {
  const pages = [
    { page: 1, text: 'The quick brown fox' },
    { page: 2, text: 'A lazy dog and a quick nap' },
    { page: 3, text: 'Nothing here' },
  ]

  it('finds every occurrence with its page and offsets', () => {
    const m = searchPages('quick', pages)
    expect(m).toEqual([
      { page: 1, start: 4, end: 9 },
      { page: 2, start: 17, end: 22 },
    ])
    expect(pages[0]!.text.slice(m[0]!.start, m[0]!.end)).toBe('quick')
  })

  it('ignores case and folds Arabic diacritics, alef variants and digits', () => {
    expect(foldForSearch('QUICK')).toBe('quick')
    expect(foldForSearch('مَرْحَبًا')).toBe(foldForSearch('مرحبا'))
    expect(foldForSearch('أحمد')).toBe(foldForSearch('احمد'))
    expect(foldForSearch('٣')).toBe('3')
    expect(foldForSearch('كتابـ')).toBe(foldForSearch('كتاب'))
    expect(searchPages('مرحبا', [{ page: 1, text: 'مَرْحَبًا بك' }])).toHaveLength(1)
  })

  it('moves between matches and wraps', () => {
    const m = searchPages('quick', pages)
    const first = nextMatch(m, null)
    expect(first).toEqual(m[0])
    expect(nextMatch(m, first)).toEqual(m[1])
    expect(nextMatch(m, m[1]!)).toEqual(m[0])
    expect(nextMatch(m, m[0]!, -1)).toEqual(m[1])
    expect(nextMatch([], null)).toBeNull()
    expect(matchCounter(m, first)).toBe('1 of 2')
    expect(matchCounter([], null)).toBe('0')
  })

  it('says how many pages an empty result searched', () => {
    expect(emptyResultLabel(1)).toBe('No matches on this page')
    expect(emptyResultLabel(120)).toBe(copy('l6.reader.noMatches', { pages: 120 }))
    expect(searchPages('   ', pages)).toEqual([])
  })

  it('stops at the limit', () => {
    expect(searchPages('a', pages, { limit: 2 })).toHaveLength(2)
  })
})

describe('outline and bookmarks', () => {
  const tree = [
    { title: 'One', page: 1, children: [{ title: 'One A', page: 2 }] },
    { title: 'Two', children: [{ title: 'Broken', page: 99 }] },
  ]

  it('flattens the tree with depth, and disables a destination it cannot resolve', () => {
    const { items, flattened } = flattenOutline(tree, 10)
    expect(flattened).toBe(false)
    expect(items.map((i) => [i.title, i.depth, i.broken])).toEqual([
      ['One', 0, null],
      ['One A', 1, null],
      ['Two', 0, 'no-destination'],
      ['Broken', 1, 'page-missing'],
    ])
    expect(items[3]!.page).toBeNull()
  })

  it('flattens a tree deeper than four levels with a note', () => {
    let deep: OutlineNode = { title: 'L5', page: 1 }
    for (let i = 4; i >= 1; i--) deep = { title: `L${i}`, page: i, children: [deep] }
    const { items, flattened } = flattenOutline([deep], 10)
    expect(flattened).toBe(true)
    expect(items.every((i) => i.depth === 0)).toBe(true)
  })

  it('sorts bookmarks in reading order and names an unlabeled one after its page', () => {
    const marks: Bookmark[] = [
      { id: 1, page: 5, fraction: 0, label: null, createdAt: 'x' },
      { id: 2, page: 2, fraction: 0.5, label: 'Halfway', createdAt: 'x' },
      { id: 3, page: 2, fraction: 0.1, label: null, createdAt: 'x' },
    ]
    expect(sortBookmarks(marks).map((b) => b.id)).toEqual([3, 2, 1])
    expect(bookmarkLabel({ page: 5, label: null })).toBe('Page 5')
    expect(bookmarkLabel({ page: 5, label: '  Chapter 2 ' })).toBe('Chapter 2')
    expect(isBookmarkSearchable({ label: '   ' })).toBe(false)
  })

  it('finds a labeled bookmark and leaves unlabeled ones out', () => {
    const marks: Bookmark[] = [
      { id: 1, page: 5, fraction: 0, label: 'Chapter 2', createdAt: 'x' },
      { id: 2, page: 6, fraction: 0, label: null, createdAt: 'x' },
    ]
    expect(matchBookmarks(marks, 'chapter').map((b) => b.id)).toEqual([1])
    expect(matchBookmarks(marks, 'page')).toEqual([])
    expect(matchBookmarks(marks, '  ')).toEqual([])
  })
})
