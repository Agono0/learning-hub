/** /api/practice-studio/sessions against an isolated temp database. CI only. */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pstudio-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/practice-studio/sessions/route').GET
  post: typeof import('@/server/handlers/practice-studio/sessions/route').POST
}
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  const route = await import('@/server/handlers/practice-studio/sessions/route')
  H = { get: route.GET, post: route.POST }
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

const URL_BASE = 'http://localhost/api/practice-studio/sessions'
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
  const res = await post({
    action: 'start',
    studio: 'free-recall',
    topic: 'Photosynthesis',
    ...over,
  })
  expect(res.status).toBe(201)
  return (await json(res)).session.id as string
}

describe('owner-session access (principal first)', () => {
  it('answers 401 to a GET and a POST with no credential, before reading the body', async () => {
    expect((await get('', {})).status).toBe(401)
    const res = await H.post(new Request(URL_BASE, { method: 'POST', body: 'not even json' }))
    expect(res.status).toBe(401)
  })

  it('serves the owner session', async () => {
    expect((await get()).status).toBe(200)
  })

  it('calls requirePrincipal before anything else in each exported handler', () => {
    const src = readFileSync(
      join(__dirname, '../src/server/handlers/practice-studio/sessions/route.ts'),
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
  it('opens a session and reports the controls the studio will run', async () => {
    const res = await post({
      action: 'start',
      studio: 'pretest',
      topic: 'Cell biology',
      controls: { scaffoldStage: 1, expertise: 2 },
    })
    expect(res.status).toBe(201)
    const body = await json(res)
    expect(body.session.status).toBe('active')
    expect(body.controls.scaffoldStage).toBe(1)
    expect(body.effective.scaffoldStage).toBe(3)
    expect(body.effective.adjustments[0]).toMatch(/expertise_reversal/)
  })

  it('rejects a bad studio, an empty topic and an out-of-range dial with 400', async () => {
    expect((await post({ action: 'start', studio: 'karaoke', topic: 'x' })).status).toBe(400)
    expect((await post({ action: 'start', studio: 'pretest', topic: '   ' })).status).toBe(400)
    expect(
      (await post({ action: 'start', studio: 'pretest', topic: 'x', controls: { loadBudget: 99 } }))
        .status,
    ).toBe(400)
  })

  it('stores the verified principal as owner and ignores a client-supplied owner', async () => {
    const id = await start({ ownerId: 'someone-else', actorId: 'someone-else', learnerId: 'x' })
    const row = db
      .getDb()
      .$client.prepare('SELECT owner_id FROM practice_studio_sessions WHERE id = ?')
      .get(id) as {
      owner_id: string
    }
    expect(row.owner_id).not.toBe('someone-else')
    expect(row.owner_id.length).toBeGreaterThan(0)
  })
})

describe('attempt and complete', () => {
  it('runs a sitting to an evaluation', async () => {
    const id = await start({ controls: { itemCount: 4 } })
    for (const [i, score] of [1, 1, 0.9, 1].entries()) {
      const res = await post({
        action: 'attempt',
        sessionId: id,
        attempt: { itemKey: `i${i}`, score, latencyMs: 30_000 },
      })
      expect(res.status).toBe(201)
      expect((await json(res)).seq).toBe(i + 1)
    }
    const full = await post({
      action: 'attempt',
      sessionId: id,
      attempt: { itemKey: 'extra', score: 1, latencyMs: 1 },
    })
    expect(full.status).toBe(409)
    expect((await json(full)).code).toBe('session_full')

    const done = await json(await post({ action: 'complete', sessionId: id }))
    expect(done.alreadyCompleted).toBe(false)
    expect(done.session.evaluation.move).toBe('fade')
    expect(done.session.attempts).toHaveLength(4)

    const late = await post({
      action: 'attempt',
      sessionId: id,
      attempt: { itemKey: 'late', score: 1, latencyMs: 1 },
    })
    expect(late.status).toBe(409)
    expect((await json(late)).code).toBe('session_completed')
    expect((await json(await post({ action: 'complete', sessionId: id }))).alreadyCompleted).toBe(
      true,
    )
  })

  it('rejects an out-of-range attempt with 400', async () => {
    const id = await start()
    const res = await post({
      action: 'attempt',
      sessionId: id,
      attempt: { itemKey: 'x', score: 2, latencyMs: 10 },
    })
    expect(res.status).toBe(400)
  })
})

describe('reads and ownership', () => {
  it('lists, filters by studio and reads one session back', async () => {
    const id = await start({ studio: 'interference', topic: 'Spanish verbs' })
    const list = await json(await get('?studio=interference'))
    expect(list.sessions.some((s: { id: string }) => s.id === id)).toBe(true)
    expect(list.sessions.every((s: { studio: string }) => s.studio === 'interference')).toBe(true)
    const one = await json(await get(`?id=${id}`))
    expect(one.session.topic).toBe('Spanish verbs')
    expect(one.session.evaluation.move).toBe('hold')
  })

  it('answers a session of another owner exactly like a missing one', async () => {
    const foreign = db.practiceStudioRepo.startSession('another-owner', {
      studio: 'pretest',
      topic: 'private',
      controls: { scaffoldStage: 3, loadBudget: 4, hintBudget: 3, expertise: 0, itemCount: 8 },
    })
    const missing = await get('?id=pss_doesnotexist')
    const other = await get(`?id=${foreign.id}`)
    expect(other.status).toBe(404)
    expect(await other.json()).toEqual(await missing.json())
    expect(
      (
        await post({
          action: 'attempt',
          sessionId: foreign.id,
          attempt: { itemKey: 'x', score: 1, latencyMs: 1 },
        })
      ).status,
    ).toBe(404)
    expect((await post({ action: 'complete', sessionId: foreign.id })).status).toBe(404)
    const list = await json(await get())
    expect(list.sessions.some((s: { id: string }) => s.id === foreign.id)).toBe(false)
  })
})
