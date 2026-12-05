/**
 * Archive browse (S3-11): the read side of a write that already worked.
 *
 * The failure this covers is the one that made the surface necessary: the tier row knows a task is
 * archived and not what the task is, so a browse built on `listArchiveTiers` alone would list ids.
 * These tests assert the content comes back, that the tier filter narrows without inventing rows,
 * that the order is newest first, and that a restore takes the task out of the browse.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  archiveTaskItem,
  completeTaskItem,
  createTaskItem,
  createTaskTag,
  listArchivedTasks,
  restoreTaskItem,
  setTaskItemTags,
} from '../src/repos/tasks'

let db: LearningHubDB
let tagId = 0

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-archive-')), 't.db') })
  tagId = createTaskTag({ name: 'shelf' }, db).id
})

function archived(title: string, tier: 'young' | 'old', at: string): number {
  const task = createTaskItem({ title }, db)
  completeTaskItem(task.id, db)
  setTaskItemTags(task.id, [tagId], db)
  archiveTaskItem(task.id, tier, at, db)
  return task.id
}

describe('listArchivedTasks', () => {
  it('returns the task content, not just the tier row', () => {
    const id = archived('read the tier', 'young', '2026-11-01T10:00:00.000Z')
    const rows = listArchivedTasks({}, db)
    const row = rows.find((r) => r.task.id === id)
    expect(row).toBeDefined()
    expect(row!.task.title).toBe('read the tier')
    expect(row!.task.tagIds).toEqual([tagId])
    expect(row!.tier).toBe('young')
    expect(row!.archivedAt).toBe('2026-11-01T10:00:00.000Z')
  })

  it('orders newest first across tiers', () => {
    const older = archived('older', 'young', '2026-10-01T10:00:00.000Z')
    const newer = archived('newer', 'old', '2026-11-20T10:00:00.000Z')
    const ids = listArchivedTasks({}, db).map((r) => r.task.id)
    expect(ids.indexOf(newer)).toBeLessThan(ids.indexOf(older))
  })

  it('narrows to one tier and keeps the other tier out', () => {
    const youngId = archived('young only', 'young', '2026-11-25T10:00:00.000Z')
    const oldId = archived('old only', 'old', '2026-11-26T10:00:00.000Z')
    const young = listArchivedTasks({ tier: 'young' }, db).map((r) => r.task.id)
    expect(young).toContain(youngId)
    expect(young).not.toContain(oldId)
    expect(listArchivedTasks({ tier: 'old' }, db).every((r) => r.tier === 'old')).toBe(true)
  })

  it('drops a task once it is restored', () => {
    const id = archived('comes back', 'young', '2026-11-27T10:00:00.000Z')
    expect(listArchivedTasks({}, db).some((r) => r.task.id === id)).toBe(true)
    expect(restoreTaskItem(id, db)).toBe(true)
    expect(listArchivedTasks({}, db).some((r) => r.task.id === id)).toBe(false)
  })
})
