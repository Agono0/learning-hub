/**
 * An import undo acts on the batch its own row says the caller owns.
 *
 * `import_batches.user_id` names the actor who made the batch, and the undo deletes the tasks that
 * batch created and empties the minutes it filled. The route reads that column rather than trusting
 * the caller, and a caller who is not that actor gets the same 404 a batch that does not exist gets,
 * with the tasks left alone.
 *
 * The row is re-pointed at another actor between the commit and the undo on purpose: it is the only
 * way to tell a route that compares the row's owner from one that only checks the row exists.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-undo-owner-')), 'own.db')

let commitRoute: typeof import('@/server/handlers/tasks/import/commit/route')
let undoRoute: typeof import('@/server/handlers/tasks/import/[batchId]/undo/route')
let dbm: typeof import('@learning-hub/db')
let schema: typeof import('@learning-hub/db/schema')

const csv = (title: string) =>
  ['title,due date,minutes,course', `${title},2027-01-20,45,Biology`].join('\n')
const BASE = 'http://localhost:3000'

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  schema = await import('@learning-hub/db/schema')
  commitRoute = await import('@/server/handlers/tasks/import/commit/route')
  undoRoute = await import('@/server/handlers/tasks/import/[batchId]/undo/route')
})

const tasks = () => dbm.listTaskItems({ parentId: 'any', includeDone: true, limit: 500 })

async function commitBatch(title: string): Promise<string> {
  const res = await commitRoute.POST(
    new OwnerRequest(`${BASE}/api/tasks/import/commit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ csv: csv(title), counts: { create: 1, merge: 0, skip: 0 } }),
    }),
  )
  expect(res.status).toBe(201)
  return ((await res.json()) as { batch: { id: string } }).batch.id
}

const undo = (batchId: string) =>
  undoRoute.POST(new OwnerRequest(`${BASE}/api/tasks/import/${batchId}/undo`, { method: 'POST' }), {
    params: Promise.resolve({ batchId }),
  })

describe('undoing an import batch that belongs to someone else', () => {
  it('answers the missing-row 404 and leaves the tasks the batch made', async () => {
    const batchId = await commitBatch('Undo me')
    expect(tasks().some((t) => t.title === 'Undo me')).toBe(true)

    // The batch now records another actor. Nothing about the caller changed.
    dbm
      .getDb()
      .update(schema.importBatches)
      .set({ userId: 'actor-not-the-caller' })
      .where(eq(schema.importBatches.id, batchId))
      .run()

    const res = await undo(batchId)
    expect(res.status).toBe(404)
    const body = (await res.json()) as { error: string; code: string }
    expect(body.code).toBe('not-found')
    expect(body.error).toBe('not-found')

    expect(tasks().some((t) => t.title === 'Undo me')).toBe(true)
  })

  it('undoes it once the row names the caller again', async () => {
    const batchId = await commitBatch('Undo me again')
    const res = await undo(batchId)
    expect(res.status).toBe(200)
    expect(((await res.json()) as { changed: boolean }).changed).toBe(true)
    expect(tasks().some((t) => t.title === 'Undo me again')).toBe(false)
  })
})
