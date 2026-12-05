/** GET and POST /api/capture/queue (CRL-007, board #2065 CAP-8): the caller's own rows, never a payload id. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cqa-')), 'test.db')

let route: typeof import('../src/server/handlers/capture/queue/route')
let repo: typeof import('@learning-hub/db').captureQueueRepo
let owner: TestOwner

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  repo = db.captureQueueRepo
  route = await import('../src/server/handlers/capture/queue/route')
})

const post = (body: unknown) =>
  route.POST(
    owner.request('/api/capture/queue', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const get = () => route.GET(owner.request('/api/capture/queue'))

describe('capture queue list and enqueue', () => {
  it('enqueues under the signed-in actor and lists it with counts', async () => {
    const res = await post({ clientId: 'a', path: '/api/hud/capture', bodyRef: 'device:a' })
    expect(res.status).toBe(200)
    const made = await res.json()
    expect(made).toMatchObject({ ok: true, created: true })
    expect(made.item).toMatchObject({ account: owner.actorId, clientId: 'a', state: 'queued' })

    const list = await (await get()).json()
    expect(list.queue.map((r: { clientId: string }) => r.clientId)).toEqual(['a'])
    expect(list.counts).toEqual({ queued: 1, sending: 0, parked: 0, total: 1 })
  })

  it('answers a repeat of the same client id with the row it already made', async () => {
    const first = await (
      await post({ clientId: 'dup', path: '/api/hud/capture', bodyRef: 'device:dup' })
    ).json()
    const again = await (
      await post({ clientId: 'dup', path: '/api/hud/capture', bodyRef: 'device:dup' })
    ).json()
    expect(again.created).toBe(false)
    expect(again.item.id).toBe(first.item.id)
  })

  it('never shows or counts another account, and takes no account from the payload', async () => {
    repo.enqueue({ account: 'someone-else', clientId: 'theirs', path: '/p', bodyRef: 'x' })
    const list = await (await get()).json()
    expect(list.queue.map((r: { clientId: string }) => r.clientId)).not.toContain('theirs')

    const forged = await post({
      clientId: 'forged',
      path: '/api/hud/capture',
      bodyRef: 'device:forged',
      account: 'someone-else',
    })
    expect(forged.status).toBe(400)
    expect(repo.listQueue('someone-else').map((r) => r.clientId)).toEqual(['theirs'])
  })

  it('refuses a bad body and a path that is not a capture write', async () => {
    expect((await post({})).status).toBe(400)
    expect((await post({ clientId: 'x', path: '/api/settings', bodyRef: 'device:x' })).status).toBe(
      400,
    )
    expect(
      (await post({ clientId: 'x', path: '/api/capture/../x', bodyRef: 'device:x' })).status,
    ).toBe(400)
  })

  it('counts parked rows and lists them last', async () => {
    const p = repo.enqueue({ account: owner.actorId, clientId: 'p', path: '/p', bodyRef: 'p' })
    for (let i = 0; i < repo.PARK_AFTER_FAILURES; i += 1) {
      const at = new Date(Date.now() + i * 120_000)
      repo.drain(owner.actorId, { now: at })
      repo.fail(owner.actorId, p.id, 'boom', { now: at })
    }
    const list = await (await get()).json()
    expect(list.counts.parked).toBe(1)
    expect(list.queue[list.queue.length - 1].clientId).toBe('p')
  })
})
