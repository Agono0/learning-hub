/** /api/collab/live over a temp database (spec 09 COL-001): the live editing switch. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-live-')), 'api.db')

type Route = typeof import('@/server/handlers/collab/live/route')
let H: Route
let scope = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/live${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const get = async () =>
  (await (await H.GET(req(`?${scope}`, 'GET', undefined, ownerHeaders()))).json()) as {
    live: boolean
  }
const put = (live: unknown, qs = `?${scope}`) => H.PUT(req(qs, 'PUT', { live }, ownerHeaders()))

beforeAll(async () => {
  H = await import('@/server/handlers/collab/live/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const w = await (
    await workspaces.POST(
      new Request('http://localhost/api/workspaces', {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: 'O' }),
      }),
    )
  ).json()
  scope = `workspaceId=${w.workspace.id}`
})

describe('/api/collab/live', () => {
  it('answers 401 with no credential and 403 for a session that is not the owner', async () => {
    expect((await H.GET(req(`?${scope}`))).status).toBe(401)
    expect((await H.PUT(req(`?${scope}`, 'PUT', { live: true }))).status).toBe(401)
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'f',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    expect((await H.GET(req(`?${scope}`, 'GET', undefined, headers))).status).toBe(403)
    expect((await H.PUT(req(`?${scope}`, 'PUT', { live: true }, headers))).status).toBe(403)
    expect((await get()).live).toBe(false)
  })

  it('is off by default and switches on and off', async () => {
    expect((await get()).live).toBe(false)
    expect(await (await put(true)).json()).toMatchObject({ ok: true, live: true })
    expect((await get()).live).toBe(true)
    await put(false)
    expect((await get()).live).toBe(false)
  })

  it('refuses a non-boolean body and a missing workspace', async () => {
    expect((await put('yes')).status).toBe(400)
    expect((await put(true, '')).status).toBe(400)
  })
})
