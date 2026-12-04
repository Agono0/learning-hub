/** POST /api/capture/queue/retry (CRL-007, board #2065 CAP-8). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cq-')), 'test.db')

let route: typeof import('../src/server/handlers/capture/queue/retry/route')
let repo: typeof import('@learning-hub/db').captureQueueRepo
let owner: TestOwner

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  repo = db.captureQueueRepo
  route = await import('../src/server/handlers/capture/queue/retry/route')
})

const post = (body: unknown) =>
  route.POST(
    owner.request('/api/capture/queue/retry', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('queue retry', () => {
  it('moves a parked item to the front and returns the new order', async () => {
    const t = (s: number) => new Date(Date.UTC(2026, 11, 4, 12, 0, s))
    const mk = (c: string, s: number) =>
      repo.enqueue({ account: owner.actorId, clientId: c, path: '/p', bodyRef: c }, { now: t(s) })
    const a = mk('a', 0)
    mk('b', 1)
    const c = mk('c', 2)
    expect(a.id).not.toBe(c.id)
    const res = await post({ id: c.id })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.template).toBe('capture.reliability.retryManual')
    expect(body.queue.map((r: { clientId: string }) => r.clientId)).toEqual(['c', 'a', 'b'])
  })

  it('answers 404 for an unknown id and 400 for a bad body', async () => {
    expect((await post({ id: 'nope' })).status).toBe(404)
    expect((await post({})).status).toBe(400)
  })
})
