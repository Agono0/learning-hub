/**
 * Trash restore (S3-12): what a delete handed back is enough to put the task back exactly.
 *
 * The interesting failure is the one a domain-snapshot rebuild causes: a field the mapping forgot
 * disappears silently. These tests compare the restored row to the row that was deleted, field by
 * field, and they cover the two refusals: an id that is taken, and an entry with no raw rows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  buildTrashEntry,
  createTaskItem,
  deleteTaskItem,
  getTaskItem,
  listTaskItems,
  restoreTrashedTask,
  createTaskTag,
  setTaskItemTags,
} from '../src/repos/tasks'
import { taskItems } from '../src/schema'
import { eq } from 'drizzle-orm'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-trash-')), 't.db') })
})

let tagId = 0

function seed(title: string) {
  const task = createTaskItem(
    {
      title,
      notes: 'the notes',
      priority: 'high',
      estimateMs: 25 * 60_000,
      due: '2026-12-02',
      deadline: '2026-12-05',
      projectId: null,
      parentId: null,
    },
    db,
  )
  const child = createTaskItem({ title: `${title} child`, parentId: task.id }, db)
  if (tagId === 0) tagId = createTaskTag({ name: 'trash-tag' }, db).id
  return { task, child }
}

describe('buildTrashEntry', () => {
  it('captures the raw rows, the subtasks and the tag links', () => {
    const { task, child } = seed('capture me')
    setTaskItemTags(task.id, [tagId], db)
    const entry = buildTrashEntry(task.id, 'task-row', db)
    expect(entry).not.toBeNull()
    expect(entry!.raw?.task).toMatchObject({ id: task.id, title: 'capture me' })
    expect(entry!.raw?.subtasks.map((row) => row.id)).toContain(child.id)
    expect(entry!.raw?.tagIds).toEqual([tagId])
  })
})

describe('restoreTrashedTask', () => {
  it('puts back the same row, the subtask and the tag link', () => {
    const { task, child } = seed('restore me')
    setTaskItemTags(task.id, [tagId], db)
    const before = db.select().from(taskItems).where(eq(taskItems.id, task.id)).get()
    const entry = buildTrashEntry(task.id, 'context-menu', db)!

    expect(deleteTaskItem(task.id, db)).toBe(true)
    expect(getTaskItem(task.id, db)).toBeNull()

    expect(restoreTrashedTask(entry, db)).toBe(true)
    const after = db.select().from(taskItems).where(eq(taskItems.id, task.id)).get()
    expect(after).toEqual(before)
    expect(listTaskItems({ parentId: task.id, database: db }).map((row) => row.id)).toEqual([
      child.id,
    ])
    expect(getTaskItem(task.id, db)?.tagIds).toEqual([tagId])
  })

  it('refuses when the id is taken rather than overwriting a live task', () => {
    const { task } = seed('already here')
    const entry = buildTrashEntry(task.id, 'task-row', db)!
    expect(restoreTrashedTask(entry, db)).toBe(false)
    expect(getTaskItem(task.id, db)?.title).toBe('already here')
  })

  it('refuses an entry written before raw rows existed', () => {
    const { task } = seed('old entry')
    const entry = buildTrashEntry(task.id, 'task-row', db)!
    const withoutRaw = { ...entry, raw: undefined }
    expect(restoreTrashedTask(withoutRaw, db)).toBe(false)
  })
})
