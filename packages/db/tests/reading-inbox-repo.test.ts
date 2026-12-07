/**
 * The reading inbox's rows (spec 18/06 RWF-009, migration 717).
 *
 * Two decisions live in this file rather than in core: `url_key` is written on every row that has an
 * address so a second import of the same bookmarks file is a no-op, and a save that matches a row
 * already in the queue answers that row instead of throwing on the unique index. The tests pin those
 * two, plus the queue's own rules: oldest save first, read items out unless asked for, and each
 * workspace's queue kept to itself.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, readingInboxRepo, setDb, type LearningHubDB } from '../src/index'
import { en as platformA11yEn } from '../../core/src/i18n/catalogs/lanes/l8-platform-a11y'
import { en as worklogEn } from '../../core/src/i18n/catalogs/lanes/s3-worklog'

let db: LearningHubDB
const ws = 'ws-1'
const now = new Date('2026-12-07T09:00:00.000Z')

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-inbox-')), 'a.db') })
  setDb(db)
})

describe('the address a duplicate is decided on', () => {
  it('answers null for no address, an empty one and whitespace', () => {
    expect(readingInboxRepo.urlKeyOf(null)).toBeNull()
    expect(readingInboxRepo.urlKeyOf(undefined)).toBeNull()
    expect(readingInboxRepo.urlKeyOf('')).toBeNull()
    expect(readingInboxRepo.urlKeyOf('   ')).toBeNull()
  })

  it('treats two spellings of one address as the same key', () => {
    expect(readingInboxRepo.urlKeyOf('http://example.com/a?utm_source=newsletter')).toBe(
      readingInboxRepo.urlKeyOf('http://example.com/a'),
    )
  })
})

describe('saving one thing to read', () => {
  it('stores the title trimmed and the folder it was given', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: '  A long read  ', url: 'https://example.com/long', folder: 'Research' },
      { db, workspaceId: ws, now },
    )
    expect(saved.duplicate).toBe(false)
    expect(saved.item?.title).toBe('A long read')
    expect(saved.item?.folder).toBe('Research')
    expect(saved.item?.readAt).toBeNull()
  })

  it('falls back to the address when the title is blank', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: '   ', url: 'https://example.com/untitled' },
      { db, workspaceId: ws, now },
    )
    expect(saved.item?.title).toBe('https://example.com/untitled')
  })

  it('times the save from now when the draft carries no time', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: platformA11yEn['exam.insights.timed'], url: 'https://example.com/timed' },
      { db, workspaceId: ws, now },
    )
    expect(saved.item?.addedAt).toBe(now.toISOString())
  })

  it('keeps a reason it knows and stores none for one it does not', () => {
    const known = readingInboxRepo.addReadingQueueItem(
      {
        title: worklogEn['worklog.range.week'],
        url: 'https://example.com/week',
        reason: 'this_week',
      },
      { db, workspaceId: ws, now },
    )
    const unknown = readingInboxRepo.addReadingQueueItem(
      { title: 'Odd reason', url: 'https://example.com/odd', reason: 'someday' as never },
      { db, workspaceId: ws, now },
    )
    expect(known.item?.reason).toBe('this_week')
    expect(unknown.item?.reason).toBeNull()
  })
})

describe('saving the same thing twice', () => {
  it('answers the stored row and adds no second one', () => {
    const first = readingInboxRepo.addReadingQueueItem(
      { title: 'Saved once', url: 'http://example.com/once' },
      { db, workspaceId: ws, now },
    )
    const again = readingInboxRepo.addReadingQueueItem(
      { title: 'Saved once, with tracking', url: 'http://example.com/once?utm_source=mail' },
      { db, workspaceId: ws, now },
    )
    expect(again.duplicate).toBe(true)
    expect(again.item?.id).toBe(first.item?.id)
    const rows = readingInboxRepo.listReadingQueue({ db, workspaceId: ws, includeRead: true })
    expect(rows.filter((r) => r.url?.includes('example.com/once'))).toHaveLength(1)
  })

  it('fills in a reason the stored row did not have, and keeps one it already has', () => {
    const first = readingInboxRepo.addReadingQueueItem(
      { title: 'No reason yet', url: 'https://example.com/noreason' },
      { db, workspaceId: ws, now },
    )
    const filled = readingInboxRepo.addReadingQueueItem(
      { title: 'No reason yet', url: 'https://example.com/noreason', reason: 'this_week' },
      { db, workspaceId: ws, now },
    )
    expect(filled.duplicate).toBe(true)
    expect(filled.item?.id).toBe(first.item?.id)
    expect(filled.item?.reason).toBe('this_week')

    const kept = readingInboxRepo.addReadingQueueItem(
      { title: 'No reason yet', url: 'https://example.com/noreason', reason: 'fun' },
      { db, workspaceId: ws, now },
    )
    expect(kept.item?.reason).toBe('this_week')
  })

  it('decides a source-only item by its source', () => {
    const first = readingInboxRepo.addReadingQueueItem(
      { title: 'A source', sourceId: 42 },
      { db, workspaceId: ws, now },
    )
    const again = readingInboxRepo.addReadingQueueItem(
      { title: 'The same source, renamed', sourceId: 42 },
      { db, workspaceId: ws, now },
    )
    expect(again.duplicate).toBe(true)
    expect(again.item?.id).toBe(first.item?.id)
    expect(again.item?.title).toBe('A source')
  })

  it('does not treat two items with neither an address nor a source as duplicates', () => {
    const first = readingInboxRepo.addReadingQueueItem(
      { title: 'A note with no address' },
      { db, workspaceId: ws, now },
    )
    const second = readingInboxRepo.addReadingQueueItem(
      { title: 'Another note with no address' },
      { db, workspaceId: ws, now },
    )
    expect(second.duplicate).toBe(false)
    expect(second.item?.id).not.toBe(first.item?.id)
  })
})

describe('the queue list', () => {
  it('answers oldest save first', () => {
    const rows = readingInboxRepo.listReadingQueue({ db, workspaceId: ws, includeRead: true })
    const times = rows.map((r) => r.addedAt)
    expect([...times].sort()).toEqual(times)
  })

  it('leaves out what was read unless the caller asks for it', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: 'Read me', url: 'https://example.com/readme' },
      { db, workspaceId: ws, now },
    )
    const id = saved.item?.id as number
    readingInboxRepo.updateReadingQueueItem(id, { read: true }, { db, workspaceId: ws, now })
    const open = readingInboxRepo.listReadingQueue({ db, workspaceId: ws })
    expect(open.map((r) => r.id)).not.toContain(id)
    const all = readingInboxRepo.listReadingQueue({ db, workspaceId: ws, includeRead: true })
    expect(all.map((r) => r.id)).toContain(id)
  })

  it('stops at the limit it is given', () => {
    expect(readingInboxRepo.listReadingQueue({ db, workspaceId: ws, limit: 2 })).toHaveLength(2)
  })

  it('keeps each workspace to its own queue', () => {
    readingInboxRepo.addReadingQueueItem(
      { title: 'Another workspace', url: 'https://example.com/elsewhere' },
      { db, workspaceId: 'ws-2', now },
    )
    const mine = readingInboxRepo.listReadingQueue({ db, workspaceId: ws, includeRead: true })
    expect(mine.map((r) => r.title)).not.toContain('Another workspace')
    const theirs = readingInboxRepo.listReadingQueue({
      db,
      workspaceId: 'ws-2',
      includeRead: true,
    })
    expect(theirs.map((r) => r.title)).toEqual(['Another workspace'])
  })
})

describe('changing an item', () => {
  it('marks it read with the time it was told, and puts it back when asked', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: 'Back and forth', url: 'https://example.com/backforth' },
      { db, workspaceId: ws, now },
    )
    const id = saved.item?.id as number
    const read = readingInboxRepo.updateReadingQueueItem(
      id,
      { read: true },
      { db, workspaceId: ws, now },
    )
    expect(read?.readAt).toBe(now.toISOString())
    const back = readingInboxRepo.updateReadingQueueItem(
      id,
      { read: false },
      { db, workspaceId: ws, now },
    )
    expect(back?.readAt).toBeNull()
  })

  it('answers the item unchanged when the patch asks for nothing', () => {
    const rows = readingInboxRepo.listReadingQueue({ db, workspaceId: ws })
    const before = rows[0]
    expect(readingInboxRepo.updateReadingQueueItem(before.id, {}, { db, workspaceId: ws })).toEqual(
      before,
    )
  })

  it('answers null for an id in another workspace', () => {
    const theirs = readingInboxRepo.listReadingQueue({ db, workspaceId: 'ws-2', includeRead: true })
    const id = theirs[0].id
    expect(
      readingInboxRepo.updateReadingQueueItem(id, { title: 'Hijacked' }, { db, workspaceId: ws }),
    ).toBeNull()
    expect(readingInboxRepo.getReadingQueueItem(id, { db, workspaceId: ws })).toBeNull()
  })
})

describe('deleting', () => {
  it('removes the row and answers true, then false - deleting is not reading', () => {
    const saved = readingInboxRepo.addReadingQueueItem(
      { title: 'Throw me away', url: 'https://example.com/throwaway' },
      { db, workspaceId: ws, now },
    )
    const id = saved.item?.id as number
    expect(readingInboxRepo.deleteReadingQueueItem(id, { db, workspaceId: ws })).toBe(true)
    expect(readingInboxRepo.getReadingQueueItem(id, { db, workspaceId: ws })).toBeNull()
    expect(readingInboxRepo.deleteReadingQueueItem(id, { db, workspaceId: ws })).toBe(false)
  })
})

describe('keys and imports', () => {
  it('covers the whole queue, read items included', () => {
    const keys = readingInboxRepo.readingQueueKeys({ db, workspaceId: ws })
    const all = readingInboxRepo.listReadingQueue({ db, workspaceId: ws, includeRead: true })
    expect(keys).toHaveLength(all.length)
    // The item marked read above is still in the key list, which is what an import skips on.
    expect(keys).toContain('url:https://example.com/readme')
  })

  it('counts an import as added and duplicate, and answers the ids it added', () => {
    const result = readingInboxRepo.addReadingQueueItems(
      [
        { title: 'Fresh one', url: 'https://example.com/fresh-1' },
        { title: 'Fresh two', url: 'https://example.com/fresh-2' },
        { title: 'Saved once, again', url: 'http://example.com/once' },
      ],
      { db, workspaceId: ws, now },
    )
    expect(result.added).toBe(2)
    expect(result.duplicates).toBe(1)
    expect(result.ids).toHaveLength(2)
  })
})
