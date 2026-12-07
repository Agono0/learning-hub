/**
 * LH-AUTH: deciding an access request grants page access, so a viewer must not be able to do it.
 * The route used to ask only for `content.read`, which let a viewer approve their own request at any
 * level. The owner still decides, and the refused call leaves the request open.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-decide-')), 'db.sqlite')

const VIEWER = 'actor-decide-viewer'
const ctx = <P extends Record<string, string>>(params: P) => ({ params: Promise.resolve(params) })

let workspaces: typeof import('@/server/handlers/workspaces/route')
let pages: typeof import('@/server/handlers/pages/route')
let requests: typeof import('@/server/handlers/pages/[id]/access-requests/route')
let guests: typeof import('@/server/handlers/pages/[id]/guests/route')
let decide: typeof import('@/server/handlers/pages/[id]/access-requests/[requestId]/decide/route')

beforeAll(async () => {
  workspaces = await import('@/server/handlers/workspaces/route')
  pages = await import('@/server/handlers/pages/route')
  requests = await import('@/server/handlers/pages/[id]/access-requests/route')
  guests = await import('@/server/handlers/pages/[id]/guests/route')
  decide = await import('@/server/handlers/pages/[id]/access-requests/[requestId]/decide/route')
})

describe('POST /api/pages/[id]/access-requests/[requestId]/decide', () => {
  it('refuses a viewer, leaves the request open, and lets the owner decide', async () => {
    const owner = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const { workspace } = await (
      await workspaces.POST(owner('workspaces', 'POST', { action: 'create', name: 'Decide' }))
    ).json()
    const workspaceId = workspace.id as string
    const s = `workspaceId=${workspaceId}`
    const created = await (
      await pages.POST(owner(`pages?${s}`, 'POST', { title: 'Guarded' }))
    ).json()
    const pageId = created.page.id as string

    addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
    const token = issueMemberSession({ workspaceId, principalId: VIEWER }).token
    const viewer = (path: string, method = 'GET', body?: unknown) =>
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

    const asked = await requests.POST(
      owner(`pages/${pageId}/access-requests?${s}`, 'POST', { level: 'view' }),
      ctx({ id: pageId }),
    )
    expect(asked.status).toBe(201)
    const requestId = (await asked.json()).request.id as string
    const path = `pages/${pageId}/access-requests/${requestId}/decide?${s}`
    const params = { id: pageId, requestId }

    const refused = await decide.POST(
      viewer(path, 'POST', { approve: true, level: 'full' }),
      ctx(params),
    )
    expect([403, 404]).toContain(refused.status)

    const approved = await decide.POST(owner(path, 'POST', { approve: true }), ctx(params))
    expect(approved.status).toBe(200)
    expect((await approved.json()).request.state).toBe('approved')
  })

  it('refuses a viewer who tries to invite a guest with edit access', async () => {
    const owner = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const { workspace } = await (
      await workspaces.POST(owner('workspaces', 'POST', { action: 'create', name: 'Guests' }))
    ).json()
    const workspaceId = workspace.id as string
    const s = `workspaceId=${workspaceId}`
    const pageId = (await (await pages.POST(owner(`pages?${s}`, 'POST', { title: 'G' }))).json())
      .page.id as string
    const viewerId = 'actor-guest-viewer'
    addPageWorkspaceMember({ workspaceId, principalId: viewerId, role: 'viewer' })
    const token = issueMemberSession({ workspaceId, principalId: viewerId }).token
    const body = { email: 'outside@example.com', level: 'edit' }
    const refused = await guests.POST(
      new Request(`http://localhost/api/pages/${pageId}/guests?${s}`, {
        method: 'POST',
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      }),
      ctx({ id: pageId }),
    )
    expect([403, 404]).toContain(refused.status)
    const allowed = await guests.POST(
      owner(`pages/${pageId}/guests?${s}`, 'POST', body),
      ctx({ id: pageId }),
    )
    expect(allowed.status).toBe(201)
  })

  it('stops an editor from approving a request above their own role', async () => {
    const owner = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const { workspace } = await (
      await workspaces.POST(owner('workspaces', 'POST', { action: 'create', name: 'Ceiling' }))
    ).json()
    const workspaceId = workspace.id as string
    const s = `workspaceId=${workspaceId}`
    const pageId = (await (await pages.POST(owner(`pages?${s}`, 'POST', { title: 'C' }))).json())
      .page.id as string
    const editorId = 'actor-ceiling-editor'
    addPageWorkspaceMember({ workspaceId, principalId: editorId, role: 'editor' })
    const token = issueMemberSession({ workspaceId, principalId: editorId }).token
    const editor = (path: string, method: string, body: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      })
    const requestId = (
      await (
        await requests.POST(
          owner(`pages/${pageId}/access-requests?${s}`, 'POST', { level: 'view' }),
          ctx({ id: pageId }),
        )
      ).json()
    ).request.id as string
    const path = `pages/${pageId}/access-requests/${requestId}/decide?${s}`
    const params = { id: pageId, requestId }
    const tooHigh = await decide.POST(
      editor(path, 'POST', { approve: true, level: 'full' }),
      ctx(params),
    )
    expect(tooHigh.status).toBe(403)
    const atOwn = await decide.POST(
      editor(path, 'POST', { approve: true, level: 'edit' }),
      ctx(params),
    )
    expect(atOwn.status).toBe(200)
  })
})
