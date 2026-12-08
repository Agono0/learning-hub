/**
 * A member who holds the right to manage a page's shares can use the share, link-access, guest and
 * publish endpoints; a member who does not is refused on the page.
 *
 * Driven through the handlers with real member sessions: an admin of the page completes a grant and
 * reads the publish settings, a viewer of the same page is refused the same way for both.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-share-')), 'db.sqlite')

const url = (p: string) => `http://localhost${p}`

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
  publish: typeof import('@/server/handlers/pages/[id]/publish/route')
}

let H: Handlers
let W = ''
let pageId = ''
const tokens: Record<string, string> = {}

const ownerJson = (p: string, method: string, body: unknown) =>
  new Request(url(p), {
    method,
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const as = (who: string, p: string, method = 'GET', body?: unknown) =>
  new Request(url(p), {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(tokens[who] as string)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
    publish: await import('@/server/handlers/pages/[id]/publish/route'),
  }
  const created = await H.workspaces.POST(
    ownerJson('/api/workspaces', 'POST', { action: 'create', name: 'Sharing' }),
  )
  W = ((await created.json()) as { workspace: { id: string } }).workspace.id
  const made = await H.pages.POST(
    ownerJson(`/api/pages?workspaceId=${W}`, 'POST', {
      title: 'Handbook',
      markdown: 'the handbook',
    }),
  )
  pageId = ((await made.json()) as { page: { id: string } }).page.id
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor_sharer', role: 'admin' })
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor_viewer', role: 'viewer' })
  for (const who of ['actor_sharer', 'actor_viewer'])
    tokens[who] = issueMemberSession({ workspaceId: W, principalId: who }).token
})

it('completes a grant for a member who may manage shares, and refuses a member who may not', async () => {
  const scope = `?workspaceId=${W}`
  const grant = await H.grants.POST(
    as('actor_sharer', `/api/pages/${pageId}/grants${scope}`, 'POST', {
      principalId: 'actor_reader',
      level: 'view',
    }),
    ctx(pageId),
  )
  expect(grant.status).toBe(201)
  const listed = await H.grants.GET(
    as('actor_sharer', `/api/pages/${pageId}/grants${scope}`),
    ctx(pageId),
  )
  expect(listed.status).toBe(200)
  const view = (await listed.json()) as { people: { principalId: string }[] }
  expect(view.people.map((row) => row.principalId)).toContain('actor_reader')

  const refusedGrant = await H.grants.POST(
    as('actor_viewer', `/api/pages/${pageId}/grants${scope}`, 'POST', {
      principalId: 'actor_other',
      level: 'view',
    }),
    ctx(pageId),
  )
  expect(refusedGrant.status).toBe(404)

  const publish = await H.publish.GET(
    as('actor_sharer', `/api/pages/${pageId}/publish${scope}`),
    ctx(pageId),
  )
  expect(publish.status).toBe(200)
  const refusedPublish = await H.publish.GET(
    as('actor_viewer', `/api/pages/${pageId}/publish${scope}`),
    ctx(pageId),
  )
  expect(refusedPublish.status).toBe(404)
})
