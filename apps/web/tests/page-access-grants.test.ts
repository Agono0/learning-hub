/**
 * Page reads go through the grant check (spec 11 PRM-004, PRM-006).
 *
 * `pageScope` is the one call every page route makes, so the check lives there: a seat in the
 * workspace is not access to a page in it, and the effective role comes from the resolver fed from
 * `page_share_grants`.
 *
 * Two facts bound what this suite can prove. A session belongs to the install owner or to nobody
 * (`packages/core/src/auth/principal.ts`, refusal `actor_not_owner`), so the only principal that
 * can reach a page route is the owner; the member cases (a grant raising or lowering, a deny
 * deciding) live in `packages/db/tests/page-access.test.ts` at the resolver. And the install owner
 * can never be denied, so the reachable proof that the route asks the resolver at all is the one
 * answer the resolver gives the owner too: a page whose ancestor chain is deeper than its limit.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import {
  createVerifiedSession,
  getDb,
  pageShareGrants,
  setPageGrant,
  workspacePages,
} from '@learning-hub/db'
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

it('refuses a caller with no session at all, on identity', async () => {
  const { workspaceId, pageId } = await page()
  const res = await read(workspaceId, pageId, { cookie: 'lh_session=not-a-session-token' })
  expect(res.status).toBe(401)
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

it('refuses a page whose ancestor chain is deeper than the resolver allows', async () => {
  const { workspaceId, pageId } = await page()
  // 70 ancestors: past MAX_ANCESTOR_DEPTH, which the resolver answers with a typed error. This is
  // the reachable case where the route's answer comes from the resolver and not from the page
  // existing, so it is what proves `pageScope` asks it at all.
  const db = getDb()
  let parentId: string | null = null
  for (let i = 0; i < 70; i += 1) {
    const id = `deep-${i}`
    db.insert(workspacePages)
      .values({
        id,
        workspaceId,
        parentId,
        kind: 'doc',
        title: `Deep ${i}`,
        icon: null,
        cover: null,
        properties: {},
        position: 'a',
        locked: false,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        deletedRootId: null,
      })
      .run()
    parentId = id
  }
  const deepPage = 'deep-leaf'
  db.insert(workspacePages)
    .values({
      id: deepPage,
      workspaceId,
      parentId,
      kind: 'doc',
      title: 'Leaf',
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      deletedRootId: null,
    })
    .run()
  expect((await read(workspaceId, deepPage)).status).toBe(404)
  expect((await read(workspaceId, pageId)).status).toBe(200)
})

it('never locks the owner out, even with a deny row that arrived around the write guard', async () => {
  const { workspaceId, pageId } = await page()
  getDb()
    .insert(pageShareGrants)
    .values({
      pageId,
      principalId: ownerActorId(),
      level: 'view',
      role: 'viewer',
      scope: 'page',
      effect: 'deny',
      principalKind: 'user',
      expiresAt: null,
      createdAt: Date.now(),
    })
    .run()
  expect((await read(workspaceId, pageId)).status).toBe(200)
})

it('refuses to store a deny row that names the owner', async () => {
  const { pageId } = await page()
  expect(() =>
    setPageGrant(
      { pageId, principalId: ownerActorId(), level: 'view', effect: 'deny' },
      { now: Date.now() },
    ),
  ).toThrow('The install owner cannot be denied a page')
})

it('answers a page that is not there with the same body as a refusal', async () => {
  const { workspaceId } = await page()
  const missing = await read(workspaceId, 'page-does-not-exist')
  expect(missing.status).toBe(404)
  expect(await missing.json()).toEqual({
    error: 'Page is unavailable in this workspace',
    detail: { code: 'not_found' },
  })
})
