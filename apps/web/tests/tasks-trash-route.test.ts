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
let cookie = ''

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

beforeAll(async () => {
  H = await import('@/server/handlers/tasks-trash/route')
  const dbm = await import('@learning-hub/db')
  const pair = await import('@/server/handlers/auth/pair/route')
  const { initDb, createTaskItem, buildTrashEntry, deleteTaskItem, getTaskItem } = dbm
  db = await initDb({ path: process.env.LEARNING_HUB_DB! })
  const task = createTaskItem({ title: 'route restore' }, db)
  ;(globalThis as { __trashEntry?: unknown }).__trashEntry = buildTrashEntry(
    task.id,
    'task-row',
    db,
  )
  deleteTaskItem(task.id, db)
  expect(getTaskItem(task.id, db)).toBeNull()

  // The route declares a caller (lane-L8 guard), so the suite arrives as the owner.
  const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
  const paired = await pair.POST(
    new Request('http://localhost:3000/api/auth/pair', {
      method: 'POST',
      headers: { ...HEADERS, 'content-type': 'application/json' },
      body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
    }),
    { params: Promise.resolve({}) },
  )
  cookie = paired.headers.get('set-cookie')!.split(';')[0]!
})

function post(body: unknown, headers: Record<string, string> = { cookie }) {
  return H.POST(
    new Request('http://localhost:3000/api/tasks/trash/restore', {
      method: 'POST',
      headers: { ...HEADERS, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
}

describe('POST /api/tasks/trash/restore', () => {
  it('refuses a caller with no session before it reads the body', async () => {
    const entry = (globalThis as { __trashEntry?: unknown }).__trashEntry
    expect((await post({ entry }, {})).status).toBe(401)
  })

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
