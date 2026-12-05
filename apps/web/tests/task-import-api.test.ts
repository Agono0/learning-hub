/**
 * Importing a task list from a CSV, end to end: preview writes nothing, commit writes the batch and
 * the tasks, undo takes back exactly what the batch made (19.08, PLN-174).
 *
 * The file has one new row, one row that matches an existing task on title and day (a merge that only
 * fills an empty minutes field), and one row with no title (skipped, with its row number). The commit
 * sends back the counts the preview showed; a different count is refused, which is what stops a
 * confirm from running against a different preview.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-task-import-')), 'api.db')

let route: typeof import('@/server/handlers/tasks/import/route')
let commitRoute: typeof import('@/server/handlers/tasks/import/commit/route')
let undoRoute: typeof import('@/server/handlers/tasks/import/[batchId]/undo/route')
let dbm: typeof import('@learning-hub/db')

const CSV = [
  'title,due date,minutes,course',
  'Read chapter 4,2027-01-20,45,Biology',
  'Existing task,2027-02-01,30,',
  ',2027-03-01,10,',
].join('\n')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  // The task the merge row is meant to find: same title and day, no minutes yet.
  dbm.createTaskItem({ title: 'Existing task', due: '2027-02-01' })
  route = await import('@/server/handlers/tasks/import/route')
  commitRoute = await import('@/server/handlers/tasks/import/commit/route')
  undoRoute = await import('@/server/handlers/tasks/import/[batchId]/undo/route')
})

const BASE = 'http://localhost:3000'
const json = (path: string, body: unknown) =>
  new OwnerRequest(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const tasks = () => dbm.listTaskItems({ parentId: 'any', includeDone: true, limit: 500 })

describe('a CSV import', () => {
  it('previews without writing anything', async () => {
    const before = tasks().length
    const res = await route.POST(json('/api/tasks/import', { csv: CSV }))
    expect(res.status).toBe(200)
    const { preview } = (await res.json()) as {
      preview: {
        counts: { create: number; merge: number; skip: number }
        skipped: { row: number; reason: string }[]
      }
    }
    expect(preview.counts).toEqual({ create: 1, merge: 1, skip: 1 })
    expect(preview.skipped).toEqual([{ row: 4, reason: 'missing-title' }])
    expect(tasks().length).toBe(before)
  })

  it('refuses a commit whose counts do not match the preview', async () => {
    const res = await commitRoute.POST(
      json('/api/tasks/import/commit', { csv: CSV, counts: { create: 5, merge: 0, skip: 0 } }),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code: string }).code).toBe('counts-not-confirmed')
  })

  it('commits the batch, creates the task and fills the merge target', async () => {
    const res = await commitRoute.POST(
      json('/api/tasks/import/commit', { csv: CSV, counts: { create: 1, merge: 1, skip: 1 } }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      batch: { id: string; rowCount: number; createdIds: string[]; filledIds: string[] }
      created: number
      filled: number
    }
    expect(body.created).toBe(1)
    expect(body.filled).toBe(1)
    expect(body.batch.rowCount).toBe(2)

    const after = tasks()
    const made = after.find((t) => t.title === 'Read chapter 4')
    expect(made).toBeTruthy()
    expect(made!.due).toBe('2027-01-20')
    expect(made!.estimateMs).toBe(45 * 60_000)
    expect(made!.importBatchId).toBe(body.batch.id)
    const merged = after.find((t) => t.title === 'Existing task')
    expect(merged!.estimateMs).toBe(30 * 60_000)
  })

  it('undoes exactly what the batch made, and only once', async () => {
    const [batch] = (
      (await (
        await route.GET(new OwnerRequest('http://localhost:3000/api/tasks/import'))
      ).json()) as { batches: { id: string; undoneAt: number | null }[] }
    ).batches
    expect(batch!.undoneAt).toBeNull()

    const res = await undoRoute.POST(
      new OwnerRequest(`http://localhost:3000/api/tasks/import/${batch!.id}/undo`, {
        method: 'POST',
      }),
      { params: Promise.resolve({ batchId: batch!.id }) },
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { deleted: number; cleared: number; changed: boolean }
    expect(body).toMatchObject({ deleted: 1, cleared: 1, changed: true })

    const after = tasks()
    expect(after.some((t) => t.title === 'Read chapter 4')).toBe(false)
    expect(after.find((t) => t.title === 'Existing task')!.estimateMs).toBeNull()

    const again = await undoRoute.POST(
      new OwnerRequest(`http://localhost:3000/api/tasks/import/${batch!.id}/undo`, {
        method: 'POST',
      }),
      { params: Promise.resolve({ batchId: batch!.id }) },
    )
    expect(((await again.json()) as { changed: boolean }).changed).toBe(false)
  })

  it('answers 404 for a batch that does not exist', async () => {
    const res = await undoRoute.POST(
      new OwnerRequest('http://localhost:3000/api/tasks/import/nope/undo', { method: 'POST' }),
      { params: Promise.resolve({ batchId: 'nope' }) },
    )
    expect(res.status).toBe(404)
  })
})
