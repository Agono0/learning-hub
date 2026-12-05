/** GET/POST /api/journal/privacy against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-jpriv-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/journal/privacy/route').GET
  post: typeof import('@/server/handlers/journal/privacy/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/journal/privacy/route')
  H = { get: route.GET, post: route.POST }
})

const URL_ = 'http://localhost/api/journal/privacy'
const post = (body: unknown, headers: Record<string, string> = ownerHeaders()) =>
  H.post(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
const read = async () => {
  const res = await H.get(new Request(URL_, { headers: ownerHeaders() }))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

describe('/api/journal/privacy', () => {
  it('starts with search off and the notice unseen', async () => {
    const { status, body } = await read()
    expect(status).toBe(200)
    expect(body).toMatchObject({ searchEnabled: false, noticeSeen: false })
  })

  it('turns search on and off, and records the notice, one field at a time', async () => {
    expect((await post({ searchEnabled: true })).status).toBe(200)
    expect((await read()).body).toMatchObject({ searchEnabled: true, noticeSeen: false })
    expect((await post({ noticeSeen: true })).status).toBe(200)
    expect((await read()).body).toMatchObject({ searchEnabled: true, noticeSeen: true })
    expect((await post({ searchEnabled: false })).status).toBe(200)
    expect((await read()).body).toMatchObject({ searchEnabled: false, noticeSeen: true })
  })

  it('refuses an empty body and a wrong type with 400', async () => {
    expect((await post({})).status).toBe(400)
    expect((await post({ searchEnabled: 'yes' })).status).toBe(400)
  })
})

describe('who may use the journal privacy route', () => {
  const asSession = (token: string, method: 'GET' | 'POST') =>
    new Request(URL_, {
      method,
      headers: {
        cookie: `lh_session=${encodeURIComponent(token)}`,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
      },
      body: method === 'POST' ? JSON.stringify({ searchEnabled: true }) : undefined,
    })

  it('answers 401 with no credential and changes nothing', async () => {
    const before = (await read()).body.searchEnabled
    expect((await H.get(new Request(URL_))).status).toBe(401)
    expect(
      (
        await H.post(
          new Request(URL_, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ searchEnabled: true }),
          }),
        )
      ).status,
    ).toBe(401)
    expect((await read()).body.searchEnabled).toBe(before)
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

  it('answers 403 for a cross-site write that carries the owner cookie', async () => {
    const res = await post(
      { searchEnabled: true },
      { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' },
    )
    expect(res.status).toBe(403)
  })
})
