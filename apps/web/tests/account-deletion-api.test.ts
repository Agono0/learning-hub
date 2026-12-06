/**
 * Account deletion over the real handlers (spec 22.17, REL-1901 to REL-1907).
 *
 * The routes read the acting account from the session, never from the body, so a request cannot be
 * filed or cancelled for someone else. This suite drives the real `requirePrincipal` with the
 * owner's credentials, and checks the states a person sees: the plan with counts, a second request
 * refused with the open one shown, a cancel that loses nothing, and the record download.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-delroute-')), 'route.db')

const url = (path: string) => `http://localhost${path}`
const Req = (path: string, init: RequestInit = {}) =>
  new Request(url(path), {
    ...init,
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
  })
const json = async (response: Response) => (await response.json()) as Body

let route: typeof import('@/server/handlers/deletion-requests/route')
let cancelRoute: typeof import('@/server/handlers/deletion-requests/[id]/cancel/route')
let recordRoute: typeof import('@/server/handlers/deletion-requests/record/route')
let schema: typeof import('@learning-hub/db')

beforeAll(async () => {
  route = await import('@/server/handlers/deletion-requests/route')
  cancelRoute = await import('@/server/handlers/deletion-requests/[id]/cancel/route')
  recordRoute = await import('@/server/handlers/deletion-requests/record/route')
  schema = await import('@learning-hub/db')
})

describe('the account deletion request', () => {
  it('lists what would go and what would stay, with counts read from the tables', async () => {
    const db = schema.getDb()
    db.insert(schema.bookmarks)
      .values({
        id: 'bm-route-1',
        workspaceId: 'ws-1',
        userId: ownerActorId(),
        kind: 'page',
        target: 'page-1',
        title: 'A page',
        sortKey: '001',
      })
      .run()

    const response = await route.GET(Req('/api/deletion-requests'))
    expect(response.status).toBe(200)
    const body = await json(response)
    expect(body.ok).toBe(true)
    expect(body.request).toBeNull()
    const deleted = body.plan.deletes.find((line: Body) => line.table === 'bookmarks')
    expect(deleted.count).toBe(1)
    expect(body.plan.keeps.length).toBeGreaterThan(0)
    expect(body.backupStatement).toContain('days')
    expect(body.scopes).toContain('account')
  })

  it('files a request and states the date', async () => {
    const response = await route.POST(
      Req('/api/deletion-requests', { method: 'POST', body: JSON.stringify({ scope: 'account' }) }),
    )
    expect(response.status).toBe(200)
    const body = await json(response)
    expect(body.ok).toBe(true)
    expect(body.request.state).toBe('scheduled')
    expect(body.scheduledLine).toContain(body.request.scheduledFor)
  })

  it('refuses a second request and shows the open one', async () => {
    const response = await route.POST(
      Req('/api/deletion-requests', { method: 'POST', body: JSON.stringify({ scope: 'account' }) }),
    )
    expect(response.status).toBe(409)
    const body = await json(response)
    expect(body.code).toBe('request-already-open')
    expect(body.openRequest.state).toBe('scheduled')
  })

  it('downloads the record of a request before the run, with the scheduled date', async () => {
    const response = await recordRoute.GET(Req('/api/deletion-requests/record'))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-disposition')).toContain('account-deletion-scheduled.txt')
    const text = await response.text()
    expect(text).toContain('Scheduled for')
    expect(text).toContain('What will be kept')
  })

  it('cancels in one action and loses nothing', async () => {
    const current = await json(await route.GET(Req('/api/deletion-requests')))
    const response = await cancelRoute.POST(
      Req(`/api/deletion-requests/${current.request.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: current.request.id }) },
    )
    expect(response.status).toBe(200)
    const body = await json(response)
    expect(body.request.state).toBe('cancelled')

    const after = await json(await route.GET(Req('/api/deletion-requests')))
    expect(after.request).toBeNull()
    // Rule 3 and 4 of REL-1903: cancelling deleted nothing.
    const bookmarks = schema.deletionCountsFor(ownerActorId(), { db: schema.getDb() }).bookmarks
    expect(bookmarks).toBe(1)
  })

  it('refuses an anonymous request and an anonymous cancel', async () => {
    const anon = new Request(url('/api/deletion-requests'), { method: 'POST', body: '{}' })
    const response = await route.POST(anon)
    expect([401, 403]).toContain(response.status)
    const cancel = await cancelRoute.POST(
      new Request(url('/api/deletion-requests/x/cancel'), { method: 'POST' }),
      {
        params: Promise.resolve({ id: 'x' }),
      },
    )
    expect([401, 403]).toContain(cancel.status)
  })
})
