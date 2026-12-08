/**
 * Review requests routes (spec 09 COL-036): create one, list a page's, answer it. A member session is
 * admitted and the page's own role decides, so the page the request names must be one the caller can
 * see; a page in another workspace answers 404.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'rev-api-')), 'api.db')

let H: {
  reviews: typeof import('@/server/handlers/reviews/route')
  one: typeof import('@/server/handlers/reviews/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    reviews: await import('@/server/handlers/reviews/route'),
    one: await import('@/server/handlers/reviews/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
  }
})

async function setup(name = 'Reviews') {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Plans', markdown: 'One' }))
  ).json()
  return { scope, page }
}

describe('/api/reviews', () => {
  it('answers 401 without a session', async () => {
    const { scope, page } = await setup()
    expect(
      (
        await H.reviews.POST(
          req(
            `reviews?${scope}`,
            'POST',
            { targetKind: 'page', targetId: page.id, pageId: page.id, assigneeId: 'nour' },
            {} as never,
          ),
        )
      ).status,
    ).toBe(401)
    expect((await H.reviews.GET(req(`reviews?${scope}`, 'GET', undefined, {}))).status).toBe(401)
  })

  it('creates a request, lists it, and refuses a self assignment', async () => {
    const { scope, page } = await setup()
    const created = await H.reviews.POST(
      req(`reviews?${scope}`, 'POST', {
        targetKind: 'comment',
        targetId: 'c1',
        pageId: page.id,
        assigneeId: 'nour',
        dueAt: 5_000,
      }),
    )
    expect(created.status).toBe(201)
    const body = await created.json()
    expect(body.request).toMatchObject({ state: 'requested', assigneeId: 'nour', dueAt: 5_000 })
    const listed = await (await H.reviews.GET(req(`reviews?${scope}&pageId=${page.id}`))).json()
    expect(listed.requests).toHaveLength(1)
    // The assigner is the session's actor, so a self assignment must name that same actor id.
    // 'local' is the pre-auth legacy id (LEGACY_ACTOR_ID), not this install's owner, so naming it
    // asks for a different person and is correctly accepted.
    const self = await H.reviews.POST(
      req(`reviews?${scope}`, 'POST', {
        targetKind: 'page',
        targetId: page.id,
        pageId: page.id,
        assigneeId: ownerActorId(),
      }),
    )
    expect(self.status).toBe(403)
  })

  it('answers a request as the assignee and refuses anyone else', async () => {
    const { scope, page } = await setup()
    const created = await (
      await H.reviews.POST(
        req(`reviews?${scope}`, 'POST', {
          targetKind: 'page',
          targetId: page.id,
          pageId: page.id,
          assigneeId: 'nour',
        }),
      )
    ).json()
    const refused = await H.one.PATCH(
      req(`reviews/${created.request.id}?${scope}`, 'PATCH', { action: 'accept' }),
      ctx(created.request.id),
    )
    // The local actor is the assigner, not the assignee, so accepting is refused.
    expect(refused.status).toBe(403)
    const cancelled = await H.one.PATCH(
      req(`reviews/${created.request.id}?${scope}`, 'PATCH', { action: 'cancel' }),
      ctx(created.request.id),
    )
    expect(cancelled.status).toBe(200)
    expect((await cancelled.json()).request.state).toBe('declined')
  })

  it('answers 404 for a page in another workspace', async () => {
    const first = await setup()
    const second = await setup('Reviews two')
    const res = await H.reviews.POST(
      req(`reviews?${second.scope}`, 'POST', {
        targetKind: 'page',
        targetId: first.page.id,
        pageId: first.page.id,
        assigneeId: 'nour',
      }),
    )
    expect(res.status).toBe(404)
  })
})
