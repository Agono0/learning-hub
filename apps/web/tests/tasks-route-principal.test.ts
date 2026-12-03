/**
 * /api/tasks establishes its caller before it reads or writes a row.
 *
 * The route used to answer GET and POST through `withRoute` with no session read at all, so
 * an unauthenticated request could list tasks and create one. This is the refusal half of the
 * fix: both methods answer 401 `auth_required` with no credentials, and a refused create
 * writes nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tasks-principal-')), 'api.db')

let route: typeof import('@/server/handlers/tasks/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/tasks/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const get = () => new Request('http://localhost:3000/api/tasks', { headers: HEADERS })

const post = (body: unknown) =>
  new Request('http://localhost:3000/api/tasks', {
    method: 'POST',
    headers: { ...HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('/api/tasks without a principal', () => {
  it('refuses the list', async () => {
    const res = await route.GET(get())
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ code: 'auth_required' })
  })

  it('refuses a create, and writes nothing', async () => {
    const before = dbm.listTaskItems({ parentId: 'any', limit: 500 }).length
    const res = await route.POST(post({ title: 'planted by an unauthenticated caller' }))
    expect(res.status).toBe(401)
    expect(dbm.listTaskItems({ parentId: 'any', limit: 500 }).length).toBe(before)
  })
})
