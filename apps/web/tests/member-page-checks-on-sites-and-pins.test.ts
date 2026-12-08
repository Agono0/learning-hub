/**
 * A member's seat on the PAGE decides the routes that touch a page from a workspace screen: the
 * share links for it, the pin to it on their home screen, and a site's language and verify writes.
 *
 * Each route is driven through its handler with a real member session, minted the way the app mints
 * one. A caller with a seat on the page gets the answer the route gives, and a caller without one
 * gets the answer a page that is not there gets, so a refusal never confirms that the page exists
 * (PRM-085). The install owner is exempt from a deny row, so the owner control on every route shows
 * that the deny is what refused the member rather than a fixture that could not have succeeded.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  ensureMemberWithHandle,
  issueMemberSession,
  setPageGrant,
} from '@learning-hub/db'
import { setSiteEditors } from '@learning-hub/db/repos/sites'
import { ownerActorId, ownerHeaders, seatOwnerIn } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-member-page-checks-')),
  'db.sqlite',
)

const url = (p: string) => `http://localhost${p}`

const ownerReq = (p: string, method = 'GET', body?: unknown) =>
  new Request(url(p), {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

type Member = {
  actor: string
  request: (p: string, method?: string, body?: unknown) => Request
}

/**
 * A member with a session pinned to the workspace, and the seats a person really has: a member row
 * in the workspace (what the share-link route reads) and, when asked for, a role on the page.
 */
function seatMember(
  workspaceId: string,
  actor: string,
  opts: { tenantRole?: string; pageRole?: string } = {},
): Member {
  if (opts.tenantRole)
    ensureMemberWithHandle({
      workspaceId,
      actorId: actor,
      email: `${actor}@example.test`,
      displayName: actor,
      handle: actor,
      role: opts.tenantRole,
    })
  if (opts.pageRole)
    addPageWorkspaceMember({ workspaceId, principalId: actor, role: opts.pageRole })
  const { token } = issueMemberSession({ workspaceId, principalId: actor })
  return {
    actor,
    request: (p, method = 'GET', body) =>
      new Request(url(p), {
        method,
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
  }
}

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  links: typeof import('@/server/handlers/access/links/route')
  pins: typeof import('@/server/handlers/nav/pins/route')
  sites: typeof import('@/server/handlers/sites/route')
  sitePages: typeof import('@/server/handlers/sites/[id]/pages/route')
  languages: typeof import('@/server/handlers/sites/[id]/languages/route')
  verify: typeof import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route')
}

let H: Handlers
let W = ''
let pageId = ''
let siteId = ''
/** An id no page has, so a route can be asked what it says about a page that is not there. */
const absentPage = 'ZZZZZZZZZZZZZZZZZZZZZZZZZZ'

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    links: await import('@/server/handlers/access/links/route'),
    pins: await import('@/server/handlers/nav/pins/route'),
    sites: await import('@/server/handlers/sites/route'),
    sitePages: await import('@/server/handlers/sites/[id]/pages/route'),
    languages: await import('@/server/handlers/sites/[id]/languages/route'),
    verify: await import('@/server/handlers/sites/[id]/pages/[pageId]/verify/route'),
  }
  const created = await H.workspaces.POST(
    ownerReq('/api/workspaces', 'POST', { action: 'create', name: 'Reach' }),
  )
  W = ((await created.json()) as { workspace: { id: string } }).workspace.id
  // The workspace the pages handler makes is a page workspace; a member row needs a live workspace
  // behind it, and the share-link route reads the caller's own member row.
  await seatOwnerIn(W)
  ensureMemberWithHandle({
    workspaceId: W,
    actorId: ownerActorId(),
    email: 'owner@example.test',
    displayName: 'owner',
    handle: 'owner_reach',
    role: 'admin',
  })
  const made = await H.pages.POST(
    ownerReq(`/api/pages?workspaceId=${W}`, 'POST', { title: 'Plan', markdown: 'the plan' }),
  )
  pageId = ((await made.json()) as { page: { id: string } }).page.id
  const site = await H.sites.POST(
    ownerReq('/api/sites', 'POST', { workspaceId: W, rootPageId: pageId, title: 'Docs' }),
  )
  siteId = ((await site.json()) as { site: { id: string } }).site.id
  await H.sitePages.POST(
    ownerReq(`/api/sites/${siteId}/pages`, 'POST', {
      pages: [{ pageId, includeChildren: false }],
    }),
  )
  setSiteEditors(siteId, [ownerActorId()])
})

describe('share links', () => {
  it('gives a member with the page a link, and answers a member without one as it answers a missing page', async () => {
    const admin = seatMember(W, 'u_share_admin', { tenantRole: 'admin', pageRole: 'editor' })
    const minted = await H.links.POST(
      admin.request('/api/access/links', 'POST', {
        workspaceId: W,
        pageId,
        role: 'viewer',
        expiry: '1d',
      }),
    )
    expect(minted.status).toBe(200)
    const made = (await minted.json()) as { token: string }
    expect(made.token.length).toBeGreaterThanOrEqual(43)
    const listed = await H.links.GET(
      admin.request(`/api/access/links?workspaceId=${W}&pageId=${pageId}`),
    )
    expect(listed.status).toBe(200)
    expect(((await listed.json()) as { links: unknown[] }).links).toHaveLength(1)

    const denied = seatMember(W, 'u_share_denied', { tenantRole: 'admin', pageRole: 'editor' })
    setPageGrant({ pageId, principalId: denied.actor, level: 'view', effect: 'deny' })
    const body = { workspaceId: W, pageId, role: 'viewer', expiry: '1d' }
    const refused = await H.links.POST(denied.request('/api/access/links', 'POST', body))
    const absent = await H.links.POST(
      denied.request('/api/access/links', 'POST', { ...body, pageId: absentPage }),
    )
    expect(refused.status).toBe(404)
    expect(refused.status).toBe(absent.status)
    expect(await refused.json()).toEqual(await absent.json())

    // The owner is exempt from a deny row, so this is the page and the route working, not a fixture.
    const owner = await H.links.POST(
      ownerReq('/api/access/links', 'POST', { ...body, role: 'commenter' }),
    )
    expect(owner.status).toBe(200)
  })
})

describe('home-screen pins', () => {
  it('pins a page the member can open, and answers a member without one as it answers a missing page', async () => {
    const viewer = seatMember(W, 'u_pin_viewer', { tenantRole: 'viewer', pageRole: 'viewer' })
    const pinned = await H.pins.POST(
      viewer.request(`/api/nav/pins?workspaceId=${W}`, 'POST', { pageId }),
    )
    expect(pinned.status).toBe(200)
    expect(((await pinned.json()) as { pins: { pageId: string }[] }).pins[0]?.pageId).toBe(pageId)

    const denied = seatMember(W, 'u_pin_denied', { tenantRole: 'viewer', pageRole: 'viewer' })
    setPageGrant({ pageId, principalId: denied.actor, level: 'view', effect: 'deny' })
    const scope = `/api/nav/pins?workspaceId=${W}`
    const refused = await H.pins.POST(denied.request(scope, 'POST', { pageId }))
    const absent = await H.pins.POST(denied.request(scope, 'POST', { pageId: absentPage }))
    expect(refused.status).toBe(404)
    expect(refused.status).toBe(absent.status)
    expect(await refused.json()).toEqual(await absent.json())

    const owner = await H.pins.POST(ownerReq(scope, 'POST', { pageId }))
    expect(owner.status).toBe(200)
  })
})

describe("a site page's language", () => {
  it('sets it for a member who may edit the page, and refuses a member who may not', async () => {
    const editor = seatMember(W, 'u_lang_editor', { pageRole: 'editor' })
    const set = await H.languages.PATCH(
      editor.request(`/api/sites/${siteId}/languages`, 'PATCH', {
        languages: ['en', 'fr'],
        primaryLanguage: 'en',
        page: { pageId, language: 'en' },
      }),
    )
    expect(set.status).toBe(200)
    const report = (await set.json()) as {
      languages: { pages: { pageId: string; language: string }[] }
    }
    expect(report.languages.pages.find((p) => p.pageId === pageId)?.language).toBe('en')

    const denied = seatMember(W, 'u_lang_denied', { pageRole: 'editor' })
    setPageGrant({ pageId, principalId: denied.actor, level: 'view', effect: 'deny' })
    const refused = await H.languages.PATCH(
      denied.request(`/api/sites/${siteId}/languages`, 'PATCH', {
        page: { pageId, language: 'en' },
      }),
    )
    expect(refused.status).toBe(404)

    const owner = await H.languages.PATCH(
      ownerReq(`/api/sites/${siteId}/languages`, 'PATCH', { page: { pageId, language: 'en' } }),
    )
    expect(owner.status).toBe(200)
  })
})

describe("a site page's check", () => {
  it('verifies it for an editor who may edit the page, and refuses an editor who may not', async () => {
    const editor = seatMember(W, 'u_verify_editor', { pageRole: 'editor' })
    const denied = seatMember(W, 'u_verify_denied', { pageRole: 'editor' })
    setSiteEditors(siteId, [ownerActorId(), editor.actor, denied.actor])
    setPageGrant({ pageId, principalId: denied.actor, level: 'view', effect: 'deny' })
    const path = `/api/sites/${siteId}/pages/${pageId}/verify`

    const checked = await H.verify.POST(editor.request(path, 'POST'))
    expect(checked.status).toBe(200)
    const mark = (await checked.json()) as { page: { pageId: string; state: string } }
    expect(mark.page.pageId).toBe(pageId)
    expect(mark.page.state).toBe('verified')

    const refused = await H.verify.POST(denied.request(path, 'POST'))
    expect(refused.status).toBe(404)

    const owner = await H.verify.POST(ownerReq(path, 'POST'))
    expect(owner.status).toBe(200)
  })
})
