/**
 * A canvas write is a content write, so the route must ask for the capability that matches it.
 *
 * `pageScope` takes the capability a request needs and defaults it to `content.read`. The canvas
 * routes passed nothing, so all of them ran at read reach: a viewer seat could create, overwrite,
 * delete and import canvases in a workspace it could only read. The refusal a seat check gives is
 * the same 404 a missing canvas gives (PRM-085), which is why these assertions read as 404 and not
 * as 403.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-canvas-write-need-')),
  'db.sqlite',
)

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  canvases: typeof import('@/server/handlers/vault/canvases/route')
  canvas: typeof import('@/server/handlers/vault/canvases/[id]/route')
  importRoute: typeof import('@/server/handlers/vault/canvases/import/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    canvases: await import('@/server/handlers/vault/canvases/route'),
    canvas: await import('@/server/handlers/vault/canvases/[id]/route'),
    importRoute: await import('@/server/handlers/vault/canvases/import/route'),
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

const EMPTY_CANVAS = JSON.stringify({ nodes: [], edges: [] })

it('a viewer seat is refused on canvas create, overwrite, delete and import; an editor is not', async () => {
  const { workspace } = await (
    await H.workspaces.POST(
      ownerReq('workspaces', 'POST', { action: 'create', name: 'Canvas writes' }),
    )
  ).json()
  const workspaceId = workspace.id as string

  addPageWorkspaceMember({ workspaceId, principalId: 'actor-canvas-view', role: 'viewer' })
  addPageWorkspaceMember({ workspaceId, principalId: 'actor-canvas-edit', role: 'editor' })
  const viewer = issueMemberSession({ workspaceId, principalId: 'actor-canvas-view' }).token
  const editor = issueMemberSession({ workspaceId, principalId: 'actor-canvas-edit' }).token

  const path = (rest: string) => `${rest}?workspaceId=${workspaceId}`

  // Reading is what a viewer seat is for, and it still works.
  expect((await H.canvases.GET(memberReq(viewer, path('vault/canvases')))).status).toBe(200)

  // Create.
  expect(
    (await H.canvases.POST(memberReq(viewer, path('vault/canvases'), 'POST', { title: 'viewer' })))
      .status,
  ).toBe(404)
  const created = await H.canvases.POST(
    memberReq(editor, path('vault/canvases'), 'POST', { title: 'editor' }),
  )
  expect(created.status).toBe(201)
  const canvasId = ((await created.json()).canvas as { id: string }).id

  // Overwrite.
  expect(
    (
      await H.canvas.PATCH(
        memberReq(viewer, path(`vault/canvases/${canvasId}`), 'PATCH', { title: 'taken' }),
        ctx(canvasId),
      )
    ).status,
  ).toBe(404)
  expect(
    (
      await H.canvas.PATCH(
        memberReq(editor, path(`vault/canvases/${canvasId}`), 'PATCH', { title: 'kept' }),
        ctx(canvasId),
      )
    ).status,
  ).toBe(200)

  // Import is a different shape: that route calls `requirePrincipal(req)` with no `allowMember`
  // before it reaches `pageScope`, so a member session is refused for its identity (403) before any
  // seat or capability is judged. The capability there still bounds a key, which is why it is set.
  expect(
    (
      await H.importRoute.POST(
        memberReq(viewer, path('vault/canvases/import'), 'POST', { text: EMPTY_CANVAS }),
      )
    ).status,
  ).toBe(403)
  expect(
    (
      await H.importRoute.POST(
        memberReq(editor, path('vault/canvases/import'), 'POST', { text: EMPTY_CANVAS }),
      )
    ).status,
  ).toBe(403)

  // Delete.
  expect(
    (
      await H.canvas.DELETE(
        memberReq(viewer, path(`vault/canvases/${canvasId}`), 'DELETE'),
        ctx(canvasId),
      )
    ).status,
  ).toBe(404)
  expect(
    (
      await H.canvas.DELETE(
        memberReq(editor, path(`vault/canvases/${canvasId}`), 'DELETE'),
        ctx(canvasId),
      )
    ).status,
  ).toBe(200)
})
