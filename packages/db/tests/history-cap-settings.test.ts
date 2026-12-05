/**
 * VRS-007 rule 1: the size cap on one page's history is stored per workspace (migration 689), a
 * lowering asks first, a refused value says why, and the sweep removes the oldest unprotected
 * versions until the page fits.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, pageSnapshots, type LearningHubDB } from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  HistorySettingsError,
  getHistorySettings,
  setHistorySettings,
} from '../src/repos/history-retention'

const DAY = 86_400_000
const NOW = Date.UTC(2027, 0, 1, 12, 0, 0)
const MB = 1024 * 1024
let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'hist-cap-')), 'db.sqlite') })
})

/** Five recent versions of 300 000 bytes each: 1.5 MB, so nothing goes under the default 5 MB cap. */
function seed(name: string) {
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'T', markdown: 'One' }, db)
  for (let i = 1; i <= 5; i++)
    db.insert(pageSnapshots)
      .values({
        id: `${page.id}-${i}`,
        pageId: page.id,
        version: i,
        kind: 'full',
        blocksJson: '[]',
        propsJson: '{"title":"T"}',
        contentHash: `h${i}`,
        checksum: 'c',
        bytes: 300_000,
        reason: i === 1 ? 'baseline' : 'save',
        createdAt: NOW - (6 - i) * DAY,
      })
      .run()
  return { ws: ws.id, id: page.id }
}
const versions = (pageId: string) =>
  db
    .select({ v: pageSnapshots.version })
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, pageId))
    .all()
    .map((r) => r.v)
    .sort((a, b) => a - b)

it('reads the 5 MB default and keeps everything under it', () => {
  const { ws, id } = seed('Cap default')
  expect(getHistorySettings(ws, NOW, db).capBytes).toBe(5 * MB)
  const result = setHistorySettings(ws, { maxVersions: 200 }, { now: NOW, db })
  expect(result.applied).toBe(true)
  expect(versions(id)).toEqual([1, 2, 3, 4, 5])
})

it('asks before a lower cap deletes, then drops the oldest unprotected versions', () => {
  const { ws, id } = seed('Cap lower')
  const asked = setHistorySettings(ws, { capBytes: 1 * MB }, { now: NOW, db })
  expect(asked.applied).toBe(false)
  expect(asked.wouldDelete.versions).toBe(2)
  expect(versions(id)).toEqual([1, 2, 3, 4, 5])
  const done = setHistorySettings(ws, { capBytes: 1 * MB }, { now: NOW, db, confirm: true })
  expect(done.applied).toBe(true)
  expect(done.freed).toEqual({ versions: 2, bytes: 600_000 })
  // The baseline and the newest version stay; versions 2 and 3 were the oldest of the rest.
  expect(versions(id)).toEqual([1, 4, 5])
  expect(getHistorySettings(ws, NOW, db).capBytes).toBe(1 * MB)
})

it('refuses a cap outside 1 to 100 MB instead of clamping it', () => {
  const { ws } = seed('Cap invalid')
  for (const bad of [500, 200 * MB])
    expect(() => setHistorySettings(ws, { capBytes: bad }, { now: NOW, db })).toThrow(
      HistorySettingsError,
    )
})

it('raises a cap without asking', () => {
  const { ws } = seed('Cap raise')
  const result = setHistorySettings(ws, { capBytes: 25 * MB }, { now: NOW, db })
  expect(result.applied).toBe(true)
  expect(result.capBytes).toBe(25 * MB)
})
