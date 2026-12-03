import { eventBus } from '@learning-hub/core/events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { historyPurges, pageSnapshots, initDb, type LearningHubDB } from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  applyStoredPageRetention,
  listStoredPageHistory,
  planStoredPageRetention,
} from '../src/repos/page-history'

const DAY = 86_400_000
const NOW = Date.UTC(2027, 0, 1, 12, 0, 0)
let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'retention-')), 'db.sqlite') })
})

function seed(
  name: string,
  rows: { version: number; age: number; pinned?: boolean; reason?: 'save' | 'baseline' }[],
) {
  const ws = createPageWorkspace(name, db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'T', markdown: 'One' }, db)
  for (const r of rows)
    db.insert(pageSnapshots)
      .values({
        id: `${page.id}-${r.version}`,
        pageId: page.id,
        version: r.version,
        kind: 'full',
        blocksJson: '[]',
        propsJson: '{"title":"T"}',
        contentHash: 'h',
        checksum: 'c',
        bytes: 10,
        reason: r.reason ?? 'save',
        pinned: r.pinned ? 1 : 0,
        createdAt: NOW - r.age * DAY,
      })
      .run()
  return { ws: ws.id, id: page.id }
}

it('keeps pinned versions, the baseline and the newest one, and names the rest', () => {
  const { ws, id } = seed('Plan', [
    { version: 1, age: 400, reason: 'baseline' },
    { version: 2, age: 200 },
    { version: 3, age: 300, pinned: true },
    { version: 4, age: 1 },
    { version: 5, age: 150 },
  ])
  const plan = planStoredPageRetention(id, ws, NOW, db)
  expect(plan.remove).toEqual([2])
  expect(plan.total).toBe(5)
  expect(plan.kept).toBe(4)
})

it('deletes only what the plan named and leaves the history readable', () => {
  const { ws, id } = seed('Delete', [
    { version: 1, age: 400, reason: 'baseline' },
    { version: 2, age: 200 },
    { version: 3, age: 1 },
  ])
  const result = applyStoredPageRetention(id, ws, NOW, db)
  expect(result.removed).toEqual([2])
  expect(listStoredPageHistory(id, ws, db).versions.map((v) => v.version)).toEqual([3, 1])
  expect(planStoredPageRetention(id, ws, NOW, db).remove).toEqual([])
})

it('has nothing to remove when every version is young', () => {
  const { ws, id } = seed('Young', [
    { version: 1, age: 1 },
    { version: 2, age: 0 },
  ])
  expect(planStoredPageRetention(id, ws, NOW, db)).toEqual({ remove: [], kept: 2, total: 2 })
})

it('routes the manual cleanup through the sweep: the purge is logged and emitted (HIS-022)', () => {
  const events: { pageId: string; removedCount: number; bytesFreed: number; cause: string }[] = []
  const off = eventBus.on('history.purged', (p) => events.push({ ...p }))
  try {
    const { ws, id } = seed('Sweep routing', [
      { version: 1, age: 400, reason: 'baseline' },
      { version: 2, age: 200 },
      { version: 3, age: 1 },
    ])
    const result = applyStoredPageRetention(id, ws, NOW, db)
    expect(result.removed).toEqual([2])
    expect(events).toEqual([
      { workspaceId: ws, pageId: id, removedCount: 1, bytesFreed: 10, cause: 'sweep' },
    ])
    const logs = db
      .select()
      .from(historyPurges)
      .all()
      .filter((r) => r.pageId === id)
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ removedCount: 1, bytesFreed: 10, cause: 'sweep' })
  } finally {
    off()
  }
})
