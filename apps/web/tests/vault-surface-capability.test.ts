/**
 * The vault surface writes workspace content, so it needs the content capabilities.
 *
 * `pageScope`'s default need is `content.read`, which a viewer holds, so a read-only seat could
 * create, edit and delete canvases, and undo a vault import. Each route now names the capability it
 * needs, and the `force=1` undo, which overrides the refusal that protects pages edited since the
 * import, needs the workspace-settings capability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'vault-cap-')), 'db.sqlite')

const VIEWER = 'actor-vault-viewer'
const EDITOR = 'actor-vault-editor'
const ADMIN = 'actor-vault-admin'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  canvases: typeof import('@/server/handlers/vault/canvases/route')
  canvas: typeof import('@/server/handlers/vault/canvases/[id]/route')
  run: typeof import('@/server/handlers/vault/runs/[id]/route')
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

function memberHeaders(actorId: string): Record<string, string> {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

let workspaceId = ''

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    canvases: await import('@/server/handlers/vault/canvases/route'),
    canvas: await import('@/server/handlers/vault/canvases/[id]/route'),
    run: await import('@/server/handlers/vault/runs/[id]/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Vault caps' }))
  ).json()
  workspaceId = workspace.id
  for (const [principalId, role] of [
    [VIEWER, 'viewer'],
    [EDITOR, 'editor'],
    [ADMIN, 'admin'],
  ] as const)
    addPageWorkspaceMember({ workspaceId, principalId, role })
})

it('refuses a viewer a canvas and lets an editor write one', async () => {
  const asViewer = await H.canvases.POST(
    req(`vault/canvases?workspaceId=${workspaceId}`, 'POST', { title: 'Viewer canvas' }, memberHeaders(VIEWER)),
  )
  expect(asViewer.status).toBe(404)

  const asEditor = await H.canvases.POST(
    req(`vault/canvases?workspaceId=${workspaceId}`, 'POST', { title: 'Editor canvas' }, memberHeaders(EDITOR)),
  )
  expect(asEditor.status).toBe(201)
  const { canvas } = await asEditor.json()

  const patchViewer = await H.canvas.PATCH(
    req(`vault/canvases/${canvas.id}?workspaceId=${workspaceId}`, 'PATCH', { title: 'Renamed' }, memberHeaders(VIEWER)),
    ctx(canvas.id),
  )
  expect(patchViewer.status).toBe(404)

  const patchEditor = await H.canvas.PATCH(
    req(`vault/canvases/${canvas.id}?workspaceId=${workspaceId}`, 'PATCH', { title: 'Renamed' }, memberHeaders(EDITOR)),
    ctx(canvas.id),
  )
  expect(patchEditor.status).toBe(200)

  const deleteViewer = await H.canvas.DELETE(
    req(`vault/canvases/${canvas.id}?workspaceId=${workspaceId}`, 'DELETE', undefined, memberHeaders(VIEWER)),
    ctx(canvas.id),
  )
  expect(deleteViewer.status).toBe(404)

  const deleteEditor = await H.canvas.DELETE(
    req(`vault/canvases/${canvas.id}?workspaceId=${workspaceId}`, 'DELETE', undefined, memberHeaders(EDITOR)),
    ctx(canvas.id),
  )
  expect(deleteEditor.status).toBe(200)
})

it('gives the forced undo to a workspace setting rather than a content delete', async () => {
  const undo = (actorId: string, force: boolean) =>
    H.run.DELETE(
      req(
        `vault/runs/no-such-run?workspaceId=${workspaceId}${force ? '&force=1' : ''}`,
        'DELETE',
        undefined,
        memberHeaders(actorId),
      ),
      ctx('no-such-run'),
    )

  // The import does not exist, so the answer for a caller that got past the capability is the
  // database's own "not found". A refusal is the page route's answer, so the two differ in body.
  const editorPlain = await undo(EDITOR, false)
  const editorForced = await undo(EDITOR, true)
  const adminForced = await undo(ADMIN, true)

  expect(editorPlain.status).toBe(404)
  expect(editorForced.status).toBe(404)
  const plainText = await editorPlain.text()
  const forcedText = await editorForced.text()
  expect(forcedText).not.toBe(plainText)
  expect(await adminForced.text()).toBe(plainText)
})
