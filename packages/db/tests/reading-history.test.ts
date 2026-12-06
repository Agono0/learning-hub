/** Migrations 511 to 514 and the reading history repo: log, trash, restore, snooze, dedupe (spec 18.51, 18.75). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  createManualHighlight,
  createSource,
  deleteHighlight,
  extractAndSaveHighlights,
  initDb,
  listAnnotationLog,
  listHighlightTrash,
  listHighlights,
  markHighlightsSeen,
  purgeHighlightTrash,
  resurfaceHighlightsQuery,
  restoreHighlight,
  setDb,
  snoozeHighlight,
  updateHighlightLink,
  updateSource,
  type LearningHubDB,
} from '../src/index'
import { listTombstones } from '../src/repos/sync-meta'
import { SKIP_TABLES } from '../src/sync'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rh-')), 'db.sqlite') })
  setDb(db)
})

const src = () => createSource({ kind: 'article', title: 'T', content: 'body' }, { db })!
const NOW = new Date('2026-11-01T10:00:00.000Z')

describe('migrations 511 to 514', () => {
  it('are registered once each, in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const id of [511, 512, 513, 514]) {
      expect(MIGRATIONS.filter((m) => m.id === id)).toHaveLength(1)
    }
  })

  it('keep the history tables device-local and add nullable columns', () => {
    expect(SKIP_TABLES.has('annotation_log')).toBe(true)
    expect(SKIP_TABLES.has('highlight_trash')).toBe(true)
    const hl = db.$client.prepare(`PRAGMA table_info("highlights")`).all() as {
      name: string
      notnull: number
    }[]
    for (const c of ['last_shown_on', 'snoozed_until']) {
      expect(hl.find((x) => x.name === c)?.notnull).toBe(0)
    }
    const so = db.$client.prepare(`PRAGMA table_info("sources")`).all() as {
      name: string
      notnull: number
    }[]
    expect(so.find((x) => x.name === 'position_word')?.notnull).toBe(0)
  })
})

describe('annotation log', () => {
  it('logs create and a note edit with the text before, and nothing for an unchanged note', () => {
    const s = src()
    const h = createManualHighlight(
      { sourceId: s.id, text: 'a highlight', note: 'first' },
      { workspaceId: WS, db },
    )!
    updateHighlightLink(h.id, { note: 'second' }, { db })
    updateHighlightLink(h.id, { note: 'second' }, { db })
    const log = listAnnotationLog(h.id, { db })
    expect(log.map((l) => l.field)).toEqual(['created', 'note'])
    expect(log[1]).toMatchObject({ before: 'first', after: 'second' })
    expect(log[0]?.before).toBeNull()
  })

  it('keeps 50 lines per annotation, dropping the oldest', () => {
    const s = src()
    const h = createManualHighlight({ sourceId: s.id, text: 'x' }, { workspaceId: WS, db })!
    for (let i = 0; i < 55; i++) updateHighlightLink(h.id, { note: `n${i}` }, { db })
    const log = listAnnotationLog(h.id, { db })
    expect(log).toHaveLength(50)
    expect(log[49]?.after).toBe('n54')
  })
})

describe('delete, trash and restore', () => {
  it('delete writes a tombstone, a trash row and a log line', () => {
    const s = src()
    const h = createManualHighlight({ sourceId: s.id, text: 'gone soon' }, { workspaceId: WS, db })!
    const trash = deleteHighlight(h.id, { now: NOW, db })!
    expect(trash.expiresAt).toBe('2026-12-01T10:00:00.000Z')
    expect(listHighlights({ db })).toEqual([])
    expect(
      listTombstones({ tableName: 'highlights', database: db.$client }).map((t) => t.recordKey),
    ).toEqual([`src:${s.id}:txt:gone soon`])
    expect(listAnnotationLog(h.id, { db }).map((l) => l.field)).toEqual(['created', 'deleted'])
    expect(deleteHighlight(999, { db })).toBeNull()
  })

  it('restores on day 29, removes the tombstone and keeps the row, with its note', () => {
    const s = src()
    const h = createManualHighlight(
      { sourceId: s.id, text: 'back again', note: 'keep me' },
      { workspaceId: WS, db },
    )!
    const trash = deleteHighlight(h.id, { now: NOW, db })!
    const day29 = new Date(NOW.getTime() + 29 * 86_400_000)
    const r = restoreHighlight(trash.id, { now: day29, db })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.highlight).toMatchObject({ id: h.id, text: 'back again', note: 'keep me' })
    expect(listTombstones({ tableName: 'highlights', database: db.$client })).toEqual([])
    expect(listHighlightTrash({ now: day29, db })).toEqual([])
    expect(listAnnotationLog(h.id, { db }).map((l) => l.field)).toEqual([
      'created',
      'deleted',
      'restored',
    ])
  })

  it('refuses day 31, a missing source and a duplicate, and the purge keeps the tombstone', () => {
    const s = src()
    const a = createManualHighlight({ sourceId: s.id, text: 'one' }, { workspaceId: WS, db })!
    const ta = deleteHighlight(a.id, { now: NOW, db })!
    const day31 = new Date(NOW.getTime() + 31 * 86_400_000)
    expect(restoreHighlight(ta.id, { now: day31, db })).toEqual({ ok: false, reason: 'expired' })
    expect(purgeHighlightTrash({ now: day31, db })).toBe(1)
    expect(listTombstones({ tableName: 'highlights', database: db.$client })).toHaveLength(1)
    expect(restoreHighlight(ta.id, { now: NOW, db })).toEqual({ ok: false, reason: 'not-found' })

    const b = createManualHighlight({ sourceId: s.id, text: 'two' }, { workspaceId: WS, db })!
    const tb = deleteHighlight(b.id, { now: NOW, db })!
    createManualHighlight({ sourceId: s.id, text: 'two' }, { workspaceId: WS, db })
    expect(restoreHighlight(tb.id, { now: NOW, db })).toEqual({ ok: false, reason: 'duplicate' })

    const c = createManualHighlight({ sourceId: s.id, text: 'three' }, { workspaceId: WS, db })!
    const tc = deleteHighlight(c.id, { now: NOW, db })!
    db.$client.prepare('DELETE FROM sources WHERE id = ?').run(s.id)
    expect(restoreHighlight(tc.id, { now: NOW, db })).toEqual({ ok: false, reason: 'source-gone' })
  })
})

describe('resurfacing columns', () => {
  it('a highlight marked seen today is not offered again today, and a snooze keeps it out', () => {
    const s = src()
    const a = createManualHighlight({ sourceId: s.id, text: 'first one' }, { workspaceId: WS, db })!
    const b = createManualHighlight(
      { sourceId: s.id, text: 'second one' },
      { workspaceId: WS, db },
    )!
    markHighlightsSeen([a.id], { now: NOW, db })
    expect(resurfaceHighlightsQuery({ workspaceId: WS, now: NOW, db }).map((h) => h.id)).toEqual([
      b.id,
    ])
    const next = new Date(NOW.getTime() + 86_400_000)
    expect(
      resurfaceHighlightsQuery({ workspaceId: WS, now: next, db })
        .map((h) => h.id)
        .sort(),
    ).toEqual([a.id, b.id].sort())
    expect(snoozeHighlight(b.id, 7, { now: NOW, db })).toMatchObject({ snoozedUntil: '2026-11-08' })
    expect(snoozeHighlight(b.id, 5, { now: NOW, db })).toBe('bad-days')
    expect(snoozeHighlight(999, 7, { now: NOW, db })).toBe('not-found')
    expect(resurfaceHighlightsQuery({ workspaceId: WS, now: next, db }).map((h) => h.id)).toEqual([
      a.id,
    ])
  })

  it('the seen bump counts once a day', () => {
    const s = src()
    const a = createManualHighlight({ sourceId: s.id, text: 'bump me' }, { workspaceId: WS, db })!
    markHighlightsSeen([a.id], { now: NOW, db })
    markHighlightsSeen([a.id], { now: NOW, db })
    expect(listHighlights({ db })[0]?.strength).toBeCloseTo(0.55, 5)
  })
})

describe('extraction and the exact position', () => {
  const TEXT =
    'Research shows that spaced practice improves recall by 30 percent over cramming. ' +
    'The key idea is that forgetting follows a curve because memories fade.'

  it('a second extraction of the same source creates no repeated rows', () => {
    const s = src()
    const first = extractAndSaveHighlights(s.id, TEXT, 8, { db })
    expect(first.rows).toHaveLength(2)
    const second = extractAndSaveHighlights(s.id, TEXT, 8, { db })
    expect(second.rows).toHaveLength(0)
    expect(second.alreadySaved).toBe(2)
    expect(listHighlights({ db })).toHaveLength(2)
  })

  it('saves and clears the exact word position', () => {
    const s = src()
    expect(
      updateSource(s.id, { position: 40, positionWord: 783 }, { workspaceId: WS, db })
        ?.positionWord,
    ).toBe(783)
    expect(updateSource(s.id, { position: 41 }, { workspaceId: WS, db })?.positionWord).toBeNull()
  })

  it('saves the exact position alone, without a percent, and keeps the percent', () => {
    const s = src()
    updateSource(s.id, { position: 40, positionWord: 10 }, { workspaceId: WS, db })
    const saved = updateSource(s.id, { positionWord: 120 }, { workspaceId: WS, db })
    expect(saved?.positionWord).toBe(120)
    expect(saved?.position).toBe(40)
    expect(saved?.lastReadAt).toEqual(expect.any(String))
  })
})
