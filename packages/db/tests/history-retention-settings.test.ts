import { eventBus } from '@learning-hub/core/events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { historyPurges, initDb, pageSnapshots, type LearningHubDB } from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { listStoredPageHistory } from '../src/repos/page-history'
import {
  HistorySettingsError,
  getHistorySettings,
  getHistoryUsage,
  setHistorySettings,
} from '../src/repos/history-retention'

const DAY = 86_400_000
const NOW = Date.UTC(2027, 0, 1, 12, 0, 0)
let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'hist-settings-')), 'db.sqlite') })
})

function seed(name: string, ages: number[]) {
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'T', markdown: 'One' }, db)
  ages.forEach((age, i) =>
    db
      .insert(pageSnapshots)
      .values({
        id: `${page.id}-${i + 1}`,
        pageId: page.id,
        version: i + 1,
        kind: 'full',
        blocksJson: '[]',
        propsJson: '{"title":"T"}',
        contentHash: `h${i}`,
        checksum: 'c',
        bytes: 100,
        reason: i === 0 ? 'baseline' : 'save',
        createdAt: NOW - age * DAY,
      })
      .run(),
  )
  return { ws: ws.id, id: page.id }
}

it('reads defaults, usage and the bytes each choice would keep', () => {
  const { ws } = seed('Defaults', [400, 200, 60, 1])
  const view = getHistorySettings(ws, NOW, db)
  expect(view.policy).toEqual({ maxAgeDays: 90, maxVersions: 200 })
  expect(view.usage).toEqual({ totalBytes: 400, totalVersions: 4 })
  const kept = Object.fromEntries(view.costs.map((c) => [String(c.maxAgeDays), c.versions]))
  expect(kept).toEqual({ '30': 2, '90': 3, '365': 4, null: 4 })
  expect(getHistoryUsage(ws, db).pages).toHaveLength(1)
})

it('asks for confirmation before a lowering deletes versions, then sweeps and logs it', () => {
  const { ws, id } = seed('Lower', [400, 200, 60, 1])
  const refused = setHistorySettings(ws, { maxAgeDays: 30 }, { now: NOW, db })
  expect(refused.applied).toBe(false)
  expect(refused.wouldDelete).toEqual({ versions: 2, bytes: 200 })
  expect(listStoredPageHistory(id, ws, db).versions).toHaveLength(4)
  const done = setHistorySettings(ws, { maxAgeDays: 30 }, { confirm: true, now: NOW, db })
  expect(done.applied).toBe(true)
  expect(done.freed).toEqual({ versions: 2, bytes: 200 })
  expect(listStoredPageHistory(id, ws, db).versions.map((v) => v.version)).toEqual([4, 1])
  expect(getHistorySettings(ws, NOW, db).lastPurge?.bytesFreed).toBe(200)
  expect(db.select().from(historyPurges).all().length).toBeGreaterThan(0)
})

it('emits history.purged with cause settings when a confirmed lowering sweeps (HIS-022)', () => {
  const events: {
    workspaceId: string
    pageId: string
    removedCount: number
    bytesFreed: number
    cause: string
  }[] = []
  const off = eventBus.on('history.purged', (p) => events.push({ ...p }))
  try {
    const { ws, id } = seed('Purge event', [400, 200, 60, 1])
    const refused = setHistorySettings(ws, { maxAgeDays: 30 }, { now: NOW, db })
    expect(refused.applied).toBe(false)
    expect(events).toEqual([])
    const done = setHistorySettings(ws, { maxAgeDays: 30 }, { confirm: true, now: NOW, db })
    expect(done.applied).toBe(true)
    expect(events).toEqual([
      { workspaceId: ws, pageId: id, removedCount: 2, bytesFreed: 200, cause: 'settings' },
    ])
  } finally {
    off()
  }
})

it('raising the limit needs no confirmation and forever keeps everything', () => {
  const { ws, id } = seed('Forever', [900, 500, 1])
  const result = setHistorySettings(ws, { maxAgeDays: null }, { now: NOW, db })
  expect(result.applied).toBe(true)
  expect(result.policy.maxAgeDays).toBeNull()
  expect(listStoredPageHistory(id, ws, db).versions).toHaveLength(3)
})

it('refuses values outside the choices and unknown workspaces', () => {
  const { ws } = seed('Bad', [1])
  expect(() => setHistorySettings(ws, { maxAgeDays: 45 }, { db })).toThrow(HistorySettingsError)
  expect(() => setHistorySettings(ws, { maxVersions: 3 }, { db })).toThrow(HistorySettingsError)
  expect(() => getHistorySettings('01ARZ3NDEKTSV4RRFFQ69G5FAV', NOW, db)).toThrow(
    HistorySettingsError,
  )
})
