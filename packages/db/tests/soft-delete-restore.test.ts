/**
 * The door back for three soft deletes: a bookmark, a streak pause and a
 * calendar feed. Each row is tombstoned by `deletedAt`, every list query
 * filters the tombstone out, and before this branch nothing cleared it, so one
 * click removed the row from the product for good while it stayed in the table.
 *
 * Not executed locally when this branch was opened: no test runner was run for
 * this branch at all. CI is the first execution.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  addFeed,
  addPause,
  getFeedSecretUrl,
  initDb,
  listFeeds,
  listPauses,
  removeFeed,
  removePause,
  restoreFeed,
  restorePause,
  pageWorkspaces,
} from '../src/index'
import * as bookmarksRepo from '../src/repos/bookmarks'

const WS = 'WS0000000000000000000000000R'
const SCOPE = { workspaceId: WS, userId: 'local' }

const fresh = async () => {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'sdr-')), 'db.sqlite') })
  db.insert(pageWorkspaces).values({ id: WS, name: 'Restore', createdAt: Date.now() }).run()
  return db
}

describe('restorePause', () => {
  it('clears the tombstone, so the ended pause is listed again', async () => {
    const db = await fresh()
    const added = addPause({ startDate: '2026-03-10', endDate: '2026-03-12' }, '2026-03-10', { db })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(removePause(added.id, { db })).toBe(true)
    expect(listPauses({ db })).toHaveLength(0)
    expect(restorePause(added.id, { db })).toBe(true)
    expect(listPauses({ db }).map((p) => p.id)).toEqual([added.id])
  })

  it('changes nothing for a live pause, so a second restore reports false', async () => {
    const db = await fresh()
    const added = addPause({ startDate: '2026-03-10', endDate: '2026-03-12' }, '2026-03-10', { db })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(restorePause(added.id, { db })).toBe(false)
    expect(restorePause(999_999, { db })).toBe(false)
  })
})

describe('restoreFeed', () => {
  it('brings the feed back with the address it was added with', async () => {
    const db = await fresh()
    const added = addFeed(
      { id: 'feed_restore', name: 'Team', url: 'https://example.com/cal.ics' },
      { db },
    )
    expect(added.ok).toBe(true)
    expect(removeFeed('feed_restore', { db })).toBe(true)
    expect(listFeeds({ db })).toHaveLength(0)
    expect(restoreFeed('feed_restore', { db })).toBe(true)
    expect(listFeeds({ db }).map((f) => f.id)).toEqual(['feed_restore'])
    expect(getFeedSecretUrl('feed_restore', { db })).toBe('https://example.com/cal.ics')
    expect(restoreFeed('feed_restore', { db })).toBe(false)
  })
})

describe('restoreBookmark', () => {
  it('returns the bookmark to the list it was removed from', async () => {
    await fresh()
    const added = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/restore',
    })
    expect(added.ok).toBe(true)
    if (!added.ok || !added.bookmark) return
    const id = added.bookmark.id
    const flat = () => {
      const live = bookmarksRepo.listBookmarks(SCOPE)
      return [...live.ungrouped, ...live.groups.flatMap((g) => g.bookmarks)]
    }
    expect(bookmarksRepo.removeBookmark(SCOPE, id).ok).toBe(true)
    expect(flat().some((b) => b.id === id)).toBe(false)
    expect(bookmarksRepo.restoreBookmark(SCOPE, id).ok).toBe(true)
    expect(flat().some((b) => b.id === id)).toBe(true)
  })

  it('refuses an id from another workspace', async () => {
    await fresh()
    const added = bookmarksRepo.addBookmark(SCOPE, {
      kind: 'url',
      target: 'https://example.com/other',
    })
    expect(added.ok).toBe(true)
    if (!added.ok || !added.bookmark) return
    const other = { workspaceId: 'WS0000000000000000000000000X', userId: 'local' }
    expect(bookmarksRepo.restoreBookmark(other, added.bookmark.id).ok).toBe(false)
  })
})
