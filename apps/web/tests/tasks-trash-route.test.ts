/**
 * POST /api/tasks/trash/restore (S3-12): the client's snapshot is what puts a deleted task back.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-trash-api-')), 't.db')

type TrashRoute = typeof import('@/server/handlers/tasks-trash/route')
let H: TrashRoute
let db: Awaited<ReturnType<typeof import('@learning-hub/db').initDb>>

beforeAll(async () => {
  H = await import('@/server/handlers/tasks-trash/route')
  const { initDb, createTaskItem, buildTrashEntry, deleteTaskItem, getTaskItem } =
    await import('@learning-hub/db')
  db = await initDb({ path: process.env.LEARNING_HUB_DB! })
  const task = createTaskItem({ title: 'route restore' }, db)
  ;(globalThis as { __trashEntry?: unknown }).__trashEntry = buildTrashEntry(
    task.id,
    'task-row',
    db,
  )
  deleteTaskItem(task.id, db)
  expect(getTaskItem(task.id, db)).toBeNull()
})

function post(body: unknown) {
  return H.POST(
    new Request('http://localhost/api/tasks/trash/restore', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

describe('POST /api/tasks/trash/restore', () => {
  it('restores the task from the snapshot the client sent back', async () => {
    const entry = (globalThis as { __trashEntry?: unknown }).__trashEntry
    const res = await post({ entry })
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean; taskId: number }
    expect(json.ok).toBe(true)
    const { getTaskItem } = await import('@learning-hub/db')
    expect(getTaskItem(json.taskId, db)?.title).toBe('route restore')
  })

  it('answers 409 when the id is taken', async () => {
    const entry = (globalThis as { __trashEntry?: unknown }).__trashEntry
    expect((await post({ entry })).status).toBe(409)
  })

  it('rejects a body that is not a trash entry', async () => {
    expect((await post({ entry: { taskId: 'x' } })).status).toBe(400)
  })
})
