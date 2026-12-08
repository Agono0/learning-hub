/**
 * LH-AUTH: a page role is a capability set, and the route asks for the capability the request needs.
 *
 * `pageScope` used to accept any non-null role, so a member holding `viewer` could PATCH a page's
 * title and markdown: the check proved a seat, not a permission. These are the cases that pin the
 * difference, one per role in `BUILTIN_ROLE_CAPABILITIES`:
 *
 *   - a viewer reads, and is refused a write and a create;
 *   - an editor writes;
 *   - the owner is unaffected.
 *
 * A refusal is the 404 an unavailable page answers with, so a probe cannot tell "no permission"
 * from "no page" (PRM-085).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'page-roles-')), 'db.sqlite')

const VIEWER = 'actor-viewer-1'
const EDITOR = 'actor-editor-1'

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

/** A session for a member, the way the app issues one: a real row and a real token. */
function memberHeaders(actorId: string, workspaceId: string): Record<string, string> {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    page: await import('@/server/handlers/pages/[id]/route'),
  }
})

async function workspaceWithPage() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Roles' }))
  ).json()
  const { page } = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  return { workspaceId: workspace.id as string, pageId: page.id as string }
}

const read = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.page.GET(
    req(`pages/${pageId}?workspaceId=${workspaceId}`, 'GET', undefined, headers),
    ctx(pageId),
  )

const write = (workspaceId: string, pageId: string, headers: Record<string, string> = {}) =>
  H.page.PATCH(
    req(`pages/${pageId}?workspaceId=${workspaceId}`, 'PATCH', { title: 'Renamed' }, headers),
    ctx(pageId),
  )

const create = (workspaceId: string, headers: Record<string, string> = {}) =>
  H.pages.POST(req(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Another' }, headers))

it('lets a viewer read the page', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  const res = await read(workspaceId, pageId, memberHeaders(VIEWER, workspaceId))
  expect(res.status).toBe(200)
})

it('refuses a viewer the write a seat alone would have allowed before', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  const res = await write(workspaceId, pageId, memberHeaders(VIEWER, workspaceId))
  expect(res.status).toBe(404)
  expect(await res.json()).toEqual({
    error: 'Page is unavailable in this workspace',
    detail: { code: 'not_found' },
  })
  // The title did not change: the refusal is the check, not a later validation.
  const after = await (await read(workspaceId, pageId)).json()
  expect(after.page.title).toBe('Shared')
})

it('refuses a viewer a new page, which names no page to check a role on', async () => {
  const { workspaceId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  const res = await create(workspaceId, memberHeaders(VIEWER, workspaceId))
  expect(res.status).toBe(404)
})

it('lets an editor write and create', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
  const headers = memberHeaders(EDITOR, workspaceId)
  const wrote = await write(workspaceId, pageId, headers)
  expect(wrote.status).toBe(200)
  expect((await wrote.json()).page.title).toBe('Renamed')
  expect((await create(workspaceId, headers)).status).toBe(201)
})

it('leaves the owner unaffected', async () => {
  const { workspaceId, pageId } = await workspaceWithPage()
  expect((await write(workspaceId, pageId)).status).toBe(200)
  expect((await create(workspaceId)).status).toBe(201)
})
