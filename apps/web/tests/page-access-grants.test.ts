/**
 * Page reads go through the grant check (spec 11 PRM-004, PRM-006).
 *
 * `pageScope` is the one call every page route makes, so the check lives there: a seat in the
 * workspace is not access to a page in it, and the effective role comes from the resolver fed from
 * `page_share_grants`.
 *
 * What this suite can prove today is bounded by one fact it also pins: a session belongs to the
 * install owner or to nobody (`packages/core/src/auth/principal.ts`, refusal `actor_not_owner`), so
 * the only principal that can reach a page route is the owner. The three-principal cases - a member
 * with a grant, a member with a deny - live in `packages/db/tests/page-access.test.ts` at the
 * resolver, and they reach a route only once a session may belong to a member.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { createVerifiedSession, setPageGrant } from '@learning-hub/db'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'page-access-route-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  page: typeof import('@/server/handlers/pages/[id]/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    page: await import('@/server/handlers/pages/[id]/route'),
  }
})

async function page() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Grants' }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  return { workspaceId: workspace.id as string, pageId: created.page.id as string }
}

const read = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.page.GET(
    req(`pages/${pageId}?workspaceId=${workspaceId}`, 'GET', undefined, headers),
    ctx(pageId),
  )

it('lets the owner read a page in their own page workspace', async () => {
  const { workspaceId, pageId } = await page()
  expect((await read(workspaceId, pageId)).status).toBe(200)
})

it('refuses a session that belongs to anyone but the owner, before any page is judged', async () => {
  const { workspaceId, pageId } = await page()
  const session = createVerifiedSession({
    actorId: 'actor-member-1',
    kind: 'browser',
    deviceLabel: 'test',
  })
  const res = await read(workspaceId, pageId, {
    cookie: `lh_session=${encodeURIComponent(session.token)}`,
  })
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('not_owner')
})

it('refuses a page a deny row names, which is the check running on a real route', async () => {
  const { workspaceId, pageId } = await page()
  setPageGrant(
    { pageId, principalId: ownerActorId(), level: 'view', effect: 'deny' },
    { now: Date.now() },
  )
  const res = await read(workspaceId, pageId)
  expect(res.status).toBe(404)
  // The same body a page that is not there answers with: a refusal never confirms existence.
  const missing = await read(workspaceId, 'page-does-not-exist')
  expect(missing.status).toBe(404)
  expect(await res.json()).toEqual(await missing.json())
})

it('reads again once the deny row is gone', async () => {
  const { workspaceId, pageId } = await page()
  setPageGrant(
    { pageId, principalId: ownerActorId(), level: 'view', effect: 'deny' },
    { now: Date.now() },
  )
  expect((await read(workspaceId, pageId)).status).toBe(404)
  setPageGrant({ pageId, principalId: ownerActorId(), level: 'view' }, { now: Date.now() })
  expect((await read(workspaceId, pageId)).status).toBe(200)
})
