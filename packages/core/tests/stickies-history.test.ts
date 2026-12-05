/** Sticky edit history and tombstones (COL-1013). */
import { describe, expect, it } from 'vitest'
import { STICKY_HISTORY_KEEP_MS, ageTombstone, pruneHistory, recordEdit, tombstone, visibleHistory, type StickyHistory } from '../src/stickies/history'

const empty: StickyHistory = { stickyId: 's1', authorId: 'author', entries: [] }

describe('COL 1013 sticky edit history', () => {
  it('each edit keeps the previous text', () => {
    const h = recordEdit(empty, 'first', 'author', 100)
    expect(h.entries).toEqual([{ text: 'first', editedAt: 100, editorId: 'author' }])
  })

  it('earlier texts are pruned after 30 days', () => {
    const h = recordEdit(empty, 'old', 'author', 0)
    expect(pruneHistory(h, STICKY_HISTORY_KEEP_MS - 1).entries).toHaveLength(1)
    expect(pruneHistory(h, STICKY_HISTORY_KEEP_MS).entries).toHaveLength(0)
  })

  it('only the author sees earlier texts, and an owner sees them for moderation', () => {
    const h = recordEdit(empty, 'old', 'author', 0)
    expect(visibleHistory(h, { id: 'author', role: 'viewer' })).toHaveLength(1)
    expect(visibleHistory(h, { id: 'other', role: 'viewer' })).toEqual([])
    expect(visibleHistory(h, { id: 'boss', role: 'owner' })).toHaveLength(1)
  })

  it('a deleted sticky keeps a tombstone, and the text is cleared after 30 days', () => {
    const t = tombstone('s1', 'gone soon', 0)
    expect(ageTombstone(t, STICKY_HISTORY_KEEP_MS - 1).text).toBe('gone soon')
    const aged = ageTombstone(t, STICKY_HISTORY_KEEP_MS)
    expect(aged.text).toBeNull()
    expect(aged.stickyId).toBe('s1')
  })
})
