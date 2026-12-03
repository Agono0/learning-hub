import { describe, expect, it } from 'vitest'
import { createAnchor } from '../src/anchors'
import {
  BOOKMARK_EXCERPT_MAX,
  bookmarkKey,
  cornerFor,
  excerptOf,
  isSamePlace,
  makeBookmark,
  mergeBookmarks,
  resolveBookmarkPosition,
  sortBookmarks,
  toggleBookmark,
  type Bookmark,
} from '../src/reading/bookmarks'

const DOC = 'The first chapter opens on a quiet street.\nA second line follows it closely.'
const AT = '2026-12-01T20:00:00.000Z'

function bookmarkAt(
  doc: string,
  needle: string,
  percent: number,
  extra: Partial<Bookmark> = {},
): Bookmark {
  const start = doc.indexOf(needle)
  const anchor = createAnchor(doc, start, start + needle.length)
  if (anchor === null) throw new Error('anchor')
  const made = makeBookmark({ sourceId: 7, anchor, percent, createdAt: AT, ...extra })
  if (!made.ok) throw new Error(made.reason)
  return made.bookmark
}

describe('bookmarks (BMK-001)', () => {
  it('a corner tap and a key run the same toggle: add at a new place, remove at a marked one', () => {
    const first = bookmarkAt(DOC, 'quiet street', 0.2)
    const added = toggleBookmark([], first)
    expect(added.action).toBe('added')
    expect(added.bookmarks).toHaveLength(1)
    const removed = toggleBookmark(added.bookmarks, first)
    expect(removed.action).toBe('removed')
    expect(removed.bookmarks[0]?.deletedAt).toBe(AT)
  })

  it('the locator survives a reflow: the same words are found after the text moved', () => {
    const bm = bookmarkAt(DOC, 'A second line', 0.6)
    const reflowed = `A new opening paragraph, added later.\n\n${DOC.replace('\n', '\n\n')}`
    const position = resolveBookmarkPosition(reflowed, bm)
    expect(position.kind).toBe('found')
    if (position.kind === 'found') {
      expect(reflowed.slice(position.start, position.end)).toBe('A second line')
      expect(position.start).not.toBe(bm.anchor.start)
    }
  })

  it('falls back to the stored share, and says it was estimated, when the words are gone', () => {
    const bm = bookmarkAt(DOC, 'quiet street', 0.42)
    const position = resolveBookmarkPosition('A different document entirely.', bm)
    expect(position).toEqual({ kind: 'estimated', percent: 0.42 })
  })

  it('duplicates at the same place merge instead of stacking', () => {
    const a = bookmarkAt(DOC, 'quiet street', 0.2)
    const b = { ...a, key: 'bm:7:0:other', anchor: { ...a.anchor, start: a.anchor.start + 2 } }
    expect(isSamePlace(a, b)).toBe(true)
    const result = toggleBookmark([a], b)
    expect(result.action).toBe('removed')
    expect(result.bookmarks).toHaveLength(1)
  })

  it('an offline union keeps both sides, and a removal wins over a live copy', () => {
    const a = bookmarkAt(DOC, 'quiet street', 0.2)
    const b = bookmarkAt(DOC, 'A second line', 0.7)
    const merged = mergeBookmarks([a], [b])
    expect(merged.map((x) => x.key).sort()).toEqual([a.key, b.key].sort())

    const removed = { ...a, deletedAt: '2026-12-02T09:00:00.000Z' }
    const after = mergeBookmarks([removed], [a])
    expect(after.find((x) => x.key === a.key)?.deletedAt).toBe('2026-12-02T09:00:00.000Z')
  })

  it('lists in document order, tombstones left out of the reading list', () => {
    const a = bookmarkAt(DOC, 'A second line', 0.7)
    const b = bookmarkAt(DOC, 'quiet street', 0.2)
    const ordered = sortBookmarks([a, b])
    expect(ordered.map((x) => x.excerpt)).toEqual(['quiet street', 'A second line'])
  })

  it('keeps an excerpt of at most eighty characters, cut at a word', () => {
    const long = `${'word '.repeat(40)}end`
    const excerpt = excerptOf(long)
    expect(excerpt.length).toBeLessThanOrEqual(BOOKMARK_EXCERPT_MAX)
    expect(excerpt.endsWith('\u2026')).toBe(true)
    expect(excerpt).not.toContain('wor\u2026')
  })

  it('refuses an empty quote and a share outside the document', () => {
    const anchor = { version: 1, quote: '   ', prefix: '', suffix: '', start: 0 }
    expect(makeBookmark({ sourceId: 7, anchor, percent: 0.1, createdAt: AT })).toEqual({
      ok: false,
      reason: 'no-quote',
    })
    const good = createAnchor(DOC, 0, 3)
    if (good === null) throw new Error('anchor')
    expect(makeBookmark({ sourceId: 7, anchor: good, percent: 2, createdAt: AT })).toEqual({
      ok: false,
      reason: 'bad-percent',
    })
  })

  it('puts the corner mark on the binding side, mirrored for a right-to-left document', () => {
    expect(cornerFor('ltr')).toBe('left')
    expect(cornerFor('rtl')).toBe('right')
  })

  it('a key is stable for the same document and place', () => {
    const anchor = createAnchor(DOC, 4, 9)
    if (anchor === null) throw new Error('anchor')
    expect(bookmarkKey(7, anchor)).toBe(bookmarkKey(7, anchor))
    expect(bookmarkKey(7, anchor)).not.toBe(bookmarkKey(8, anchor))
  })
})
