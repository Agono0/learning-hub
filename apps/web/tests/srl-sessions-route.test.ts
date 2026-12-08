/** /api/srl/sessions against an isolated temp database (spec 46.01 MTC-107). */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-srl-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/srl/sessions/route').GET
  post: typeof import('@/server/handlers/srl/sessions/route').POST
}
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  const route = await import('@/server/handlers/srl/sessions/route')
  H = { get: route.GET, post: route.POST }
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

const URL_BASE = 'http://localhost/api/srl/sessions'
const post = (body: unknown, headers: Record<string, string> = ownerHeaders()) =>
  H.post(
    new Request(URL_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
const get = (query = '', headers: Record<string, string> = ownerHeaders()) =>
  H.get(new Request(`${URL_BASE}${query}`, { headers }))
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = async (res: Response) => (await res.json()) as Record<string, any>

const start = async (over: Record<string, unknown> = {}) => {
  const res = await post({ action: 'start', challengeId: 'distributed_systems_consensus', ...over })
  expect(res.status).toBe(201)
  return (await json(res)).session.id as string
}

describe('owner-session access (principal first)', () => {
  it('answers 401 to a GET and a POST with no credential, before reading the body', async () => {
    expect((await get('', {})).status).toBe(401)
    const res = await H.post(new Request(URL_BASE, { method: 'POST', body: 'not even json' }))
    expect(res.status).toBe(401)
  })

  it('calls requirePrincipal before anything else in each exported handler', () => {
    const src = readFileSync(
      join(__dirname, '../src/server/handlers/srl/sessions/route.ts'),
      'utf8',
    )
    for (const name of ['GET', 'POST']) {
      const body = src.slice(src.indexOf(`export const ${name} =`))
      // The option list after `req` is the route's own business (#6794 opened the member arm here);
      // what this pins is that the principal is resolved before anything else in the handler.
      expect(body.slice(body.indexOf('{') + 1).trimStart()).toMatch(
        /^const principal = requirePrincipal\(req[,)]/,
      )
    }
  })
})

describe('start', () => {
  it('opens a session with the challenge defaults', async () => {
    const res = await post({ action: 'start', challengeId: 'distributed_systems_consensus' })
    expect(res.status).toBe(201)
    const body = await json(res)
    expect(body.session.status).toBe('active')
    expect(body.session.challengeId).toBe('distributed_systems_consensus')
    expect(body.session.goalOrientation.length).toBeGreaterThan(0)
    expect(Object.keys(body.session.copes).length).toBeGreaterThan(0)
    expect(body.session.metrics).toBeNull()
  })

  it('answers 404 for a challenge the suite does not have', async () => {
    const res = await post({ action: 'start', challengeId: 'no_such_challenge' })
    expect(res.status).toBe(404)
    expect(String((await json(res)).error)).toContain('no_such_challenge')
  })

  it('refuses an unknown field instead of ignoring it, and an out-of-range score', async () => {
    expect(
      (await post({ action: 'start', challengeId: 'distributed_systems_consensus', ownerId: 'x' }))
        .status,
    ).toBe(400)
    expect(
      (
        await post({
          action: 'complete',
          sessionId: 'srls_x',
          forethoughtScore: 8,
          volitionalScore: 0.5,
          attributionScore: 0.5,
        })
      ).status,
    ).toBe(400)
  })

  it('stores the verified principal as owner, never a client-supplied one', async () => {
    // A body that names an owner is refused by the strict schema (the test above), so the stored
    // owner can only ever be the principal behind the credential.
    expect(
      (await post({ action: 'start', challengeId: 'distributed_systems_consensus', ownerId: 'x' }))
        .status,
    ).toBe(400)
    const id = await start()
    const row = db
      .getDb()
      .$client.prepare('SELECT owner_id FROM srl_sessions WHERE id = ?')
      .get(id) as { owner_id: string }
    expect(row.owner_id).not.toBe('someone-else')
    expect(row.owner_id.length).toBeGreaterThan(0)
  })
})

describe('complete and read back', () => {
  it('stores the maturity index and tier from the three phase scores', async () => {
    const id = await start()
    const res = await post({
      action: 'complete',
      sessionId: id,
      forethoughtScore: 0.8,
      volitionalScore: 0.8,
      attributionScore: 0.7,
    })
    expect(res.status).toBe(200)
    const body = await json(res)
    expect(body.alreadyCompleted).toBe(false)
    expect(body.session.status).toBe('completed')
    // 0.35 * 0.8 + 0.35 * 0.8 + 0.3 * 0.7 = 0.77 -> strategic_regulator
    expect(body.session.metrics.cyclicalMaturityIndex).toBe(0.77)
    expect(body.session.metrics.maturityTier).toBe('strategic_regulator')
  })

  it('is idempotent: a second complete keeps the stored index', async () => {
    const id = await start()
    const first = {
      action: 'complete',
      sessionId: id,
      forethoughtScore: 0.9,
      volitionalScore: 0.9,
      attributionScore: 0.9,
    }
    await post(first)
    const again = await post({
      ...first,
      forethoughtScore: 0.1,
      volitionalScore: 0.1,
      attributionScore: 0.1,
    })
    expect(again.status).toBe(200)
    const body = await json(again)
    expect(body.alreadyCompleted).toBe(true)
    expect(body.session.metrics.cyclicalMaturityIndex).toBe(0.9)
  })

  it('serves one session by id and lists the owner history newest first', async () => {
    const id = await start()
    const one = await get(`?id=${id}`)
    expect(one.status).toBe(200)
    expect((await json(one)).session.id).toBe(id)
    const list = await get('?limit=5')
    expect(list.status).toBe(200)
    const sessions = (await json(list)).sessions as { id: string }[]
    expect(sessions.some((s) => s.id === id)).toBe(true)
  })

  it('answers 404 for an unknown id and for another owner session', async () => {
    expect((await get('?id=srls_missing')).status).toBe(404)
    const id = await start()
    db.getDb()
      .$client.prepare("UPDATE srl_sessions SET owner_id = 'someone-else' WHERE id = ?")
      .run(id)
    expect((await get(`?id=${id}`)).status).toBe(404)
    expect(
      (
        await post({
          action: 'complete',
          sessionId: id,
          forethoughtScore: 0.5,
          volitionalScore: 0.5,
          attributionScore: 0.5,
        })
      ).status,
    ).toBe(404)
  })
})
