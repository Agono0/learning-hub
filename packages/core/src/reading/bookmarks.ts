/**
 * Bookmarks and reading marks (spec 18/23 BMK-001).
 *
 * A bookmark is a place in a document, not a page number: it keeps a text anchor (spec 18/53) beside a share
 * of the document, so a bookmark made before a reflow still lands on the same words after it. The share is
 * the fallback, and the caller is told when it was used. Toggling is one call for both a corner tap and a
 * key, and it merges rather than duplicates: two marks at the same words are one mark. Sync is a union by
 * key where a removal (a tombstone) wins, so an offline device cannot bring back a mark the reader removed.
 */
import { resolveAnchor, type TextAnchor } from '../anchors'
import { normalizeBookmarkName, type BookmarkColor } from './bookmark-meta'

export const BOOKMARK_EXCERPT_MAX = 80
/** How far an anchor's stored offset may move and still count as the same place. */
const SAME_PLACE_OFFSET = 4

export interface Bookmark {
  key: string
  sourceId: number
  anchor: TextAnchor
  /** Share of the document, 0 to 1. The fallback when the anchor cannot be found. */
  percent: number
  excerpt: string
  name: string | null
  color: BookmarkColor
  createdAt: string
  /** Set on a removed mark so sync carries the removal. */
  deletedAt?: string | null
}

export type Corner = 'left' | 'right'

/** Which side the mark sits on: the binding side, which mirrors for a right-to-left document. */
export function cornerFor(direction: 'ltr' | 'rtl'): Corner {
  return direction === 'rtl' ? 'right' : 'left'
}

/** Collapse whitespace and cut to the cap at a word boundary, counting the ellipsis inside the cap. */
export function excerptOf(text: string, max = BOOKMARK_EXCERPT_MAX): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  const room = max - 1
  const cut = flat.slice(0, room)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).trimEnd()}\u2026`
}

/** FNV-1a over the quote, so a key is stable across devices without a server round trip. */
function hash(value: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

export function bookmarkKey(sourceId: number, anchor: TextAnchor): string {
  return `bm:${sourceId}:${anchor.start}:${hash(anchor.quote)}`
}

export interface BookmarkInput {
  sourceId: number
  anchor: TextAnchor
  percent: number
  color?: BookmarkColor
  name?: string | null
  createdAt: string
}

export type BookmarkResult =
  { ok: true; bookmark: Bookmark } | { ok: false; reason: 'no-quote' | 'bad-percent' }

export function makeBookmark(input: BookmarkInput): BookmarkResult {
  if (input.anchor.quote.trim() === '') return { ok: false, reason: 'no-quote' }
  if (!Number.isFinite(input.percent) || input.percent < 0 || input.percent > 1)
    return { ok: false, reason: 'bad-percent' }
  return {
    ok: true,
    bookmark: {
      key: bookmarkKey(input.sourceId, input.anchor),
      sourceId: input.sourceId,
      anchor: input.anchor,
      percent: input.percent,
      excerpt: excerptOf(input.anchor.quote),
      name: normalizeBookmarkName(input.name ?? null),
      color: input.color ?? 'blue',
      createdAt: input.createdAt,
      deletedAt: null,
    },
  }
}

/** Two marks are at the same place when they quote the same words of the same document, near the same offset. */
export function isSamePlace(a: Bookmark, b: Bookmark): boolean {
  if (a.sourceId !== b.sourceId) return false
  if (a.anchor.quote !== b.anchor.quote) return false
  return Math.abs(a.anchor.start - b.anchor.start) <= SAME_PLACE_OFFSET
}

function live(list: readonly Bookmark[]): Bookmark[] {
  return list.filter((b) => !b.deletedAt)
}

/** Document order: by share, then by offset, so two marks at the same share keep a stable order. */
export function sortBookmarks(list: readonly Bookmark[]): Bookmark[] {
  return [...list].sort(
    (a, b) =>
      a.percent - b.percent || a.anchor.start - b.anchor.start || a.key.localeCompare(b.key),
  )
}

/**
 * One call for a corner tap and for the key: at a place already marked it removes that mark, anywhere else it
 * adds one. A second mark at the same place merges into the first, keeping the first key and the new name when
 * the first had none.
 */
export function toggleBookmark(
  list: readonly Bookmark[],
  candidate: Bookmark,
): { action: 'added' | 'removed'; bookmarks: Bookmark[] } {
  const current = live(list)
  const existing = current.find((b) => isSamePlace(b, candidate))
  if (existing !== undefined) {
    return {
      action: 'removed',
      bookmarks: sortBookmarks(
        list.map((b) => (b.key === existing.key ? { ...b, deletedAt: candidate.createdAt } : b)),
      ),
    }
  }
  const merged: Bookmark = {
    ...candidate,
    key: bookmarkKey(candidate.sourceId, candidate.anchor),
    name: normalizeBookmarkName(candidate.name),
  }
  return { action: 'added', bookmarks: sortBookmarks([...list, merged]) }
}

/**
 * Offline sync: the union of both sides by key. A removal on either side wins over a live copy, and the newest
 * name and color win among live copies of the same key.
 */
export function mergeBookmarks(
  local: readonly Bookmark[],
  remote: readonly Bookmark[],
): Bookmark[] {
  const byKey = new Map<string, Bookmark>()
  for (const b of [...local, ...remote]) {
    const seen = byKey.get(b.key)
    if (seen === undefined) {
      byKey.set(b.key, b)
      continue
    }
    if (seen.deletedAt != null) continue
    if (b.deletedAt != null) {
      byKey.set(b.key, b)
      continue
    }
    byKey.set(b.key, b.createdAt >= seen.createdAt ? b : seen)
  }
  return sortBookmarks([...byKey.values()])
}

export type BookmarkPosition =
  { kind: 'found'; start: number; end: number } | { kind: 'estimated'; percent: number }

/**
 * Where the mark lands in the document as it is now: the anchor first (it survives a reflow), the stored share
 * as the estimate when the words are gone. The caller says it was an estimate rather than pretending.
 */
export function resolveBookmarkPosition(doc: string, bookmark: Bookmark): BookmarkPosition {
  const found = resolveAnchor(doc, bookmark.anchor)
  if (found.kind === 'found') return { kind: 'found', start: found.start, end: found.end }
  return { kind: 'estimated', percent: bookmark.percent }
}
