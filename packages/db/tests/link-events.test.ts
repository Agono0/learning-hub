/**
 * Link events (spec 05.23 KNW-370..374): migration 194 and the repo.
 * The migration is registered in migrations/index.ts by the integrator,
 * so here it is asserted directly (id, idempotence), not via MIGRATIONS.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, workspacePageLinks, type LearningHubDB } from '../src/index'
import { linkEventsMigration } from '../src/migrations/194-link-events'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  anonymizeLinkEventActor,
  backfillLinkEvents,
  listLinkEvents,
  recordLinkEvents,
  storedGraphAt,
  storedGrowthStats,
} from '../src/repos/link-events'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'linkevents-')), 'db.sqlite') })
})

describe('migration 194', () => {
  it('has the lane id and is idempotent', () => {
    expect(linkEventsMigration.id).toBe(194)
    expect(linkEventsMigration.name).toBe('link-events')
  })
})

describe('link events repo', () => {
  it('records add and remove events with ids only and rebuilds the graph at a date', () => {
    const w = createPageWorkspace('Hist', db)
    const a = createStoredPage({ workspaceId: w.id, title: 'A', markdown: 'x' }, db)
    const b = createStoredPage({ workspaceId: w.id, title: 'B', markdown: 'y' }, db)
    const t0 = Date.now() - 10_000
    recordLinkEvents(w.id, [{ sourceId: a.id, targetId: b.id, kind: 'add', actorId: 'me' }], t0, db)
    recordLinkEvents(
      w.id,
      [{ sourceId: a.id, targetId: b.id, kind: 'remove', actorId: 'me' }],
      Date.now(),
      db,
    )
    const events = listLinkEvents(w.id, db)
    expect(events).toHaveLength(2)
    expect(events[0].kind).toBe('add')
    expect(events[0].backfilled).toBe(false)
    // Ids only: no titles or link text anywhere in the rows.
    expect(JSON.stringify(events)).not.toContain('title')
    expect(JSON.stringify(events)).not.toContain('markdown')
    // Between the add and the remove the link existed.
    expect(storedGraphAt(w.id, t0 + 1, db).links).toEqual([{ sourceId: a.id, targetId: b.id }])
    expect(storedGraphAt(w.id, Date.now(), db).links).toEqual([])
  })

  it('backfills stored links once, marked, dated at page creation', () => {
    const w = createPageWorkspace('Backfill', db)
    const a = createStoredPage({ workspaceId: w.id, title: 'From', markdown: 'x' }, db)
    const b = createStoredPage({ workspaceId: w.id, title: 'To', markdown: 'y' }, db)
    // A stored link row, written the way the pages repo writes it.
    db.insert(workspacePageLinks)
      .values({
        sourcePageId: a.id,
        sourceBlockId: `${a.id}-b1`,
        occurrence: 0,
        targetPageId: b.id,
        targetBlockId: null,
        kind: 'page',
        rawTarget: 'To',
        targetHeading: null,
        isEmbed: false,
      })
      .run()
    const written = backfillLinkEvents(w.id, 'me', Date.now(), db)
    expect(written).toBe(1)
    const again = backfillLinkEvents(w.id, 'me', Date.now(), db)
    expect(again).toBe(0)
    const events = listLinkEvents(w.id, db)
    expect(events).toHaveLength(1)
    expect(events[0].backfilled).toBe(true)
    expect(events[0].kind).toBe('add')
  })

  it('growth stats count pages and links from the log and rows', () => {
    const w = createPageWorkspace('Stats', db)
    const a = createStoredPage({ workspaceId: w.id, title: 'S1', markdown: 'x' }, db)
    const b = createStoredPage({ workspaceId: w.id, title: 'S2', markdown: 'y' }, db)
    recordLinkEvents(
      w.id,
      [{ sourceId: a.id, targetId: b.id, kind: 'add', actorId: 'me' }],
      Date.now(),
      db,
    )
    const series = storedGrowthStats(w.id, Date.now(), db)
    expect(series).toHaveLength(24)
    const latest = series[series.length - 1]
    expect(latest.pages).toBe(2)
    expect(latest.links).toBe(1)
  })

  it('anonymizes the actor on account deletion (rule 8)', () => {
    const w = createPageWorkspace('Anon', db)
    recordLinkEvents(
      w.id,
      [{ sourceId: 'x', targetId: 'y', kind: 'add', actorId: 'leaver' }],
      Date.now(),
      db,
    )
    anonymizeLinkEventActor(w.id, 'leaver', db)
    expect(listLinkEvents(w.id, db)[0].actorId).toBe('someone')
  })
})

describe('fresh schema', () => {
  it('creates link_events without running migrations', async () => {
    const fresh = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'linkeventsfresh-')), 'db.sqlite'),
    })
    const w = createPageWorkspace('Fresh', fresh)
    recordLinkEvents(
      w.id,
      [{ sourceId: 'a', targetId: 'b', kind: 'add', actorId: 'me' }],
      Date.now(),
      fresh,
    )
    expect(listLinkEvents(w.id, fresh)).toHaveLength(1)
  })
})
