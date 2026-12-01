/** GET/POST /api/srl/sessions against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-srl-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/srl/sessions/route').GET
  post: typeof import('@/server/handlers/srl/sessions/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/srl/sessions/route')
  H = { get: route.GET, post: route.POST }
})

const URL_ = 'http://localhost/api/srl/sessions'
const cycle = {
  forethoughtScore: 0.82,
  volitionalScore: 0.9,
  attributionScore: 0.7,
  selfEvaluationScore: 0.9,
  accurateAttribution: true,
}
const post = (body: unknown, headers: Record<string, string> = ownerHeaders()) =>
  H.post(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
const list = async (query = '') => {
  const res = await H.get(new Request(`${URL_}${query}`, { headers: ownerHeaders() }))
  return {
    status: res.status,
    body: (await res.json()) as {
      sessions: { maturityIndex: number; tier: string; goalAttainment: number }[]
      trend: { direction: string; sessionCount: number; change: number | null }
    },
  }
}

describe('/api/srl/sessions', () => {
  it('starts empty and reports no trend', async () => {
    const { status, body } = await list()
    expect(status).toBe(200)
    expect(body.sessions).toEqual([])
    expect(body.trend.direction).toBe('insufficient_data')
  })

  it('derives the index, tier and goal on the server and ignores client values for them', async () => {
    const res = await post({
      ...cycle,
      maturityIndex: 0,
      tier: 'naive_regulator',
      goalAttainment: -2,
      ownerId: 'someone-else',
    })
    expect(res.status).toBe(201)
    const { session } = (await res.json()) as {
      session: { maturityIndex: number; tier: string; goalAttainment: number }
    }
    expect(session).toMatchObject({
      maturityIndex: 0.81,
      tier: 'strategic_regulator',
      goalAttainment: 2,
    })
  })

  it('trends over saved sessions, newest first in the list', async () => {
    await post({
      forethoughtScore: 0.2,
      volitionalScore: 0.2,
      attributionScore: 0.2,
      selfEvaluationScore: 0.3,
      accurateAttribution: false,
    })
    const { body } = await list()
    expect(body.sessions).toHaveLength(2)
    expect(body.sessions[0]?.tier).toBe('naive_regulator')
    expect(body.trend).toMatchObject({ sessionCount: 2, direction: 'declining' })
  })

  it('refuses out-of-range scores and a bad limit with 400', async () => {
    expect((await post({ ...cycle, forethoughtScore: 7 })).status).toBe(400)
    expect((await list('?limit=0')).status).toBe(400)
    expect((await list('?limit=5000')).status).toBe(400)
  })
})

describe('who may use the SRL session routes', () => {
  const asSession = (token: string, method: 'GET' | 'POST') =>
    new Request(URL_, {
      method,
      headers: {
        cookie: `lh_session=${encodeURIComponent(token)}`,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
      },
      body: method === 'POST' ? JSON.stringify(cycle) : undefined,
    })

  it('answers 401 with no credential and stores nothing', async () => {
    const before = (await list()).body.sessions.length
    const read = await H.get(new Request(URL_))
    const write = await H.post(
      new Request(URL_, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(cycle),
      }),
    )
    expect(read.status).toBe(401)
    expect(write.status).toBe(401)
    expect((await list()).body.sessions.length).toBe(before)
  })

  it('answers 403 for a valid session that is not the owner', async () => {
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'foreign',
    })
    expect((await H.get(asSession(foreign.token, 'GET'))).status).toBe(403)
    expect((await H.post(asSession(foreign.token, 'POST'))).status).toBe(403)
  })

  it('answers 403 when the owner session is cross-site on a write', async () => {
    const res = await post(cycle, { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' })
    expect(res.status).toBe(403)
  })
})
