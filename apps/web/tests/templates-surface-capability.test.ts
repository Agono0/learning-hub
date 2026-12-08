/**
 * The template routes write workspace content, so they need the content capabilities.
 *
 * `pageScope`'s default need is `content.read`, which a viewer holds, so a read-only seat could save
 * a template, turn one into a page, delete a template and import a pack. `fill` renders a body and
 * writes nothing, so it stays a read.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'tpl-cap-')), 'db.sqlite')

const VIEWER = 'actor-tpl-cap-viewer'
const EDITOR = 'actor-tpl-cap-editor'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  templates: typeof import('@/server/handlers/templates/route')
  packImport: typeof import('@/server/handlers/templates/pack/import/route')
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
    templates: await import('@/server/handlers/templates/route'),
    packImport: await import('@/server/handlers/templates/pack/import/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Template caps' }))
  ).json()
  workspaceId = workspace.id
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
})

const save = (headers: Record<string, string>) =>
  H.templates.POST(
    req(`templates?workspaceId=${workspaceId}`, 'POST', { action: 'save', title: 'A template', body: 'Hello {{name}}' }, headers),
  )

it('refuses a viewer a saved template and lets an editor keep one', async () => {
  const asViewer = await save(memberHeaders(VIEWER))
  expect(asViewer.status).toBe(404)

  const asEditor = await save(memberHeaders(EDITOR))
  expect(asEditor.status).toBe(201)
  const { template } = await asEditor.json()

  const pageViewer = await H.templates.POST(
    req(`templates?workspaceId=${workspaceId}`, 'POST', { action: 'create-page', templateId: template.id }, memberHeaders(VIEWER)),
  )
  expect(pageViewer.status).toBe(404)

  const pageEditor = await H.templates.POST(
    req(`templates?workspaceId=${workspaceId}`, 'POST', { action: 'create-page', templateId: template.id }, memberHeaders(EDITOR)),
  )
  expect(pageEditor.status).toBe(201)

  const fillViewer = await H.templates.POST(
    req(`templates?workspaceId=${workspaceId}`, 'POST', { action: 'fill', body: 'Hi {{name}}', values: { name: 'A' } }, memberHeaders(VIEWER)),
  )
  expect(fillViewer.status).toBe(200)

  const deleteViewer = await H.templates.DELETE(
    req(`templates?workspaceId=${workspaceId}&id=${template.id}`, 'DELETE', undefined, memberHeaders(VIEWER)),
  )
  expect(deleteViewer.status).toBe(404)

  const deleteEditor = await H.templates.DELETE(
    req(`templates?workspaceId=${workspaceId}&id=${template.id}`, 'DELETE', undefined, memberHeaders(EDITOR)),
  )
  expect(deleteEditor.status).toBe(200)
})

it('refuses a viewer a pack import that an editor reaches', async () => {
  const body = { packBase64: 'not-base64' }
  const asViewer = await H.packImport.POST(
    req(`templates/pack/import?workspaceId=${workspaceId}`, 'POST', body, memberHeaders(VIEWER)),
  )
  expect(asViewer.status).toBe(404)

  const asEditor = await H.packImport.POST(
    req(`templates/pack/import?workspaceId=${workspaceId}`, 'POST', body, memberHeaders(EDITOR)),
  )
  expect(asEditor.status).toBe(400)
})
