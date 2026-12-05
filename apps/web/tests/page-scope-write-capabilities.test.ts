/**
 * A route that writes workspace-shared data asks for a write capability.
 *
 * `pageScope` used to default its capability to `content.read`, so a write route that passed nothing
 * let a viewer seat write. These are the two shapes that argument has to cover:
 *
 * - a whole route that is a workspace write (`templates` save, `graph/filters`), where the capability
 *   is the route's own and does not depend on the request;
 * - a route that writes either the caller's own row or a shared one depending on the body
 *   (`graph/presets` with `scope: 'workspace'`), where the capability has to follow the body. Both
 *   directions are asserted, because a fix that refuses both would pass a one-directional test and
 *   break a learner's own presets.
 *
 * The refusal a seat check gives is the neutral 404 (`pageUnavailable`, PRM-085), not a 403.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scope-write-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  templates: typeof import('@/server/handlers/templates/route')
  presets: typeof import('@/server/handlers/graph/presets/route')
  filters: typeof import('@/server/handlers/graph/filters/route')
  backupSchedule: typeof import('@/server/handlers/backup/schedule/route')
  pages: typeof import('@/server/handlers/pages/route')
  accessRequests: typeof import('@/server/handlers/pages/[id]/access-requests/route')
  vaultFiles: typeof import('@/server/handlers/vault/files/route')
  vaultFile: typeof import('@/server/handlers/vault/files/[id]/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
  approvals: typeof import('@/server/handlers/reviews/approvals/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    templates: await import('@/server/handlers/templates/route'),
    presets: await import('@/server/handlers/graph/presets/route'),
    filters: await import('@/server/handlers/graph/filters/route'),
    backupSchedule: await import('@/server/handlers/backup/schedule/route'),
    pages: await import('@/server/handlers/pages/route'),
    accessRequests: await import('@/server/handlers/pages/[id]/access-requests/route'),
    vaultFiles: await import('@/server/handlers/vault/files/route'),
    vaultFile: await import('@/server/handlers/vault/files/[id]/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
    approvals: await import('@/server/handlers/reviews/approvals/route'),
  }
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const ownerReq = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const memberReq = (token: string, path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function seats() {
  const { workspace } = await (
    await H.workspaces.POST(ownerReq('workspaces', 'POST', { action: 'create', name: 'Writes' }))
  ).json()
  const workspaceId = workspace.id as string
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-view', role: 'viewer' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-edit', role: 'editor' })
  return {
    workspaceId,
    viewer: issueMemberSession({ workspaceId, principalId: 'actor-view' }).token,
    editor: issueMemberSession({ workspaceId, principalId: 'actor-edit' }).token,
  }
}

it('a viewer seat cannot save a workspace template; an editor can', async () => {
  const { workspaceId, viewer, editor } = await seats()
  const body = { action: 'save', title: 't', body: 'x' }
  expect(
    (await H.templates.POST(memberReq(viewer, `templates?workspaceId=${workspaceId}`, 'POST', body)))
      .status,
  ).toBe(404)
  expect(
    (await H.templates.POST(memberReq(editor, `templates?workspaceId=${workspaceId}`, 'POST', body)))
      .status,
  ).toBe(201)
})

it('a viewer seat cannot create a shared graph filter; an editor can', async () => {
  const { workspaceId, viewer, editor } = await seats()
  const body = { name: 'f', filter: {} }
  const viewerRes = await H.filters.POST(
    memberReq(viewer, `graph/filters?workspaceId=${workspaceId}`, 'POST', body),
  )
  expect(viewerRes.status).toBe(404)
  const editorRes = await H.filters.POST(
    memberReq(editor, `graph/filters?workspaceId=${workspaceId}`, 'POST', body),
  )
  expect([200, 201]).toContain(editorRes.status)
})

it('a viewer keeps personal graph presets and loses workspace ones', async () => {
  const { workspaceId, viewer, editor } = await seats()
  const path = `graph/presets?workspaceId=${workspaceId}`

  const personal = await H.presets.POST(
    memberReq(viewer, path, 'POST', { name: 'mine', filter: {}, scope: 'personal' }),
  )
  expect(personal.status).toBe(201)

  const shared = await H.presets.POST(
    memberReq(viewer, path, 'POST', { name: 'shared', filter: {}, scope: 'workspace' }),
  )
  expect(shared.status).toBe(404)

  const editorShared = await H.presets.POST(
    memberReq(editor, path, 'POST', { name: 'shared-editor', filter: {}, scope: 'workspace' }),
  )
  expect(editorShared.status).toBe(201)
})

it('a backup schedule is a settings write: an editor seat with content.edit is still refused', async () => {
  // The capability choice is the assertion. `settings.workspace` is what a backup schedule asks for,
  // and an editor holds `content.edit` without holding it - so a wrong choice of `content.edit` here
  // would let this editor through and the test would fail.
  const { workspaceId, viewer, editor } = await seats()
  const body = { enabled: true, frequency: 'daily', hour: 3 }
  const path = `backup/schedule?workspaceId=${workspaceId}`
  expect((await H.backupSchedule.PUT(memberReq(viewer, path, 'PUT', body))).status).toBe(404)
  expect((await H.backupSchedule.PUT(memberReq(editor, path, 'PUT', body))).status).toBe(404)
})

// This one does not discriminate the capability: a member holds a workspace seat, not a page grant,
// so `requirePageAccess` answers the neutral 404 on a page route whether the need is read or
// `sharing.invite`. It is here to record the refusal, not to prove the choice - the backup test
// above is the one that would fail if a capability were chosen wrongly.
it('an access request is refused to a viewer seat', async () => {
  const { workspaceId, viewer, editor } = await seats()
  const created = await (
    await H.pages.POST(ownerReq(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Shared' }))
  ).json()
  const pageId = created.page.id as string
  const path = `pages/${pageId}/access-requests?workspaceId=${workspaceId}`
  const body = { level: 'view', note: 'please' }
  expect((await H.accessRequests.POST(memberReq(viewer, path, 'POST', body), ctx(pageId))).status).toBe(404)
  expect(
    [200, 201, 403].includes(
      (await H.accessRequests.POST(memberReq(editor, path, 'POST', body), ctx(pageId))).status,
    ),
  ).toBe(true)
})

it('a vault file delete is a content.delete write: a viewer seat is refused, an editor is not', async () => {
  const { workspaceId, viewer, editor } = await seats()
  const upload = await H.vaultFiles.POST(
    ownerReq(`vault/files?workspaceId=${workspaceId}`, 'POST', {
      name: 'note.txt',
      dataBase64: Buffer.from('hello').toString('base64'),
    }),
  )
  expect(upload.status).toBe(201)
  const fileId = ((await upload.json()).file as { id: string }).id

  expect(
    (await H.vaultFile.DELETE(memberReq(viewer, `vault/files/${fileId}?workspaceId=${workspaceId}`, 'DELETE'), ctx(fileId))).status,
  ).toBe(404)
  expect(
    (await H.vaultFile.DELETE(memberReq(editor, `vault/files/${fileId}?workspaceId=${workspaceId}`, 'DELETE'), ctx(fileId))).status,
  ).toBe(200)
})

it('a review approval is a content.edit write: a viewer with a page grant is still refused', async () => {
  // The viewer is given a real page grant here on purpose. Without it the page route answers the
  // neutral 404 whatever the capability is, which is what makes the access-request test above
  // non-discriminating; with it, the only thing standing between the viewer and the write is the
  // capability `pageScope` asks for.
  const { workspaceId, viewer } = await seats()
  const created = await (
    await H.pages.POST(ownerReq(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Reviewed' }))
  ).json()
  const pageId = created.page.id as string
  const grant = await H.grants.POST(
    ownerReq(`pages/${pageId}/grants?workspaceId=${workspaceId}`, 'POST', {
      principalId: 'actor-view',
      level: 'view',
    }),
    ctx(pageId),
  )
  expect([200, 201]).toContain(grant.status)

  const res = await H.approvals.POST(
    memberReq(viewer, `reviews/approvals?workspaceId=${workspaceId}`, 'POST', {
      pageId,
      decision: 'approved',
    }),
  )
  expect(res.status).toBe(404)
})
