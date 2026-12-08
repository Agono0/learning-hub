/**
 * The link reads answer for the page the request names, not for the workspace it names.
 *
 * `/api/links/stats`, `/api/links/query` and `/api/links/ambiguous` take their page from the query
 * string, so the page check inside `pageScope` sees no page in the path and proves only the
 * workspace seat. A member whose seat is in the workspace but who may not open a page could read
 * that page's link counts, walk the graph from it, and list the ambiguous links written in it.
 *
 * Each route is driven through the real handler with a real member session: a member who may open
 * the page gets the route's own answer, and a member who may not gets the answer a page that does
 * not exist gets, with no title of it in the body. The install owner is exempt from the deny and
 * still gets the answer, which is what says the check is the page's access and not a new wall.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-links-reads-')), 'db.sqlite')

let W = ''
let openPage = ''
let hiddenPage = ''
const MISSING = '01JQZ0000000000000000000A'
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  stats: typeof import('@/server/handlers/links/stats/route')
  query: typeof import('@/server/handlers/links/query/route')
  ambiguous: typeof import('@/server/handlers/links/ambiguous/route')
}

const req = (path: string, who = 'owner') =>
  new Request(`http://localhost/api/${path}`, {
    headers:
      who === 'owner'
        ? ownerHeaders()
        : {
            cookie: `lh_session=${encodeURIComponent(tokens[who] as string)}`,
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
          },
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    stats: await import('@/server/handlers/links/stats/route'),
    query: await import('@/server/handlers/links/query/route'),
    ambiguous: await import('@/server/handlers/links/ambiguous/route'),
  }
  W = (
    await (
      await H.workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'Links reads' }),
        }),
      )
    ).json()
  ).workspace.id
  const make = async (title: string, markdown: string) =>
    (
      await (
        await H.pages.POST(
          new Request(`http://localhost/api/pages?workspaceId=${W}`, {
            method: 'POST',
            headers: { ...ownerHeaders(), 'content-type': 'application/json' },
            body: JSON.stringify({ title, markdown }),
          }),
        )
      ).json()
    ).page.id as string
  openPage = await make('Open page', 'readable')
  hiddenPage = await make('Hidden page', 'not for this member')
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-view', role: 'viewer' })
  tokens['actor-view'] = issueMemberSession({ workspaceId: W, principalId: 'actor-view' }).token
  setPageGrant({ pageId: hiddenPage, principalId: 'actor-view', level: 'view', effect: 'deny' })
})

/** The three reads, each taking the page from the query string. */
const reads: Record<string, (pageId: string, who: string) => Promise<Response>> = {
  stats: (pageId, who) => H.stats.GET(req(`links/stats?workspaceId=${W}&pageId=${pageId}`, who)),
  query: (pageId, who) => H.query.GET(req(`links/query?workspaceId=${W}&pageId=${pageId}`, who)),
  ambiguous: (pageId, who) =>
    H.ambiguous.GET(req(`links/ambiguous?workspaceId=${W}&pageId=${pageId}`, who)),
}

describe('a member who may open the page', () => {
  it.each(Object.keys(reads))('reads %s', async (route) => {
    const res = await (reads[route] as (pageId: string, who: string) => Promise<Response>)(
      openPage,
      'actor-view',
    )
    expect(res.status).toBe(200)
  })
})

describe('a member with no seat on the page', () => {
  it.each(Object.keys(reads))('gets the answer a missing page gets, on %s', async (route) => {
    const call = reads[route] as (pageId: string, who: string) => Promise<Response>
    const denied = await call(hiddenPage, 'actor-view')
    const missing = await call(MISSING, 'actor-view')
    expect(missing.status).toBe(404)
    expect(denied.status).toBe(404)
    expect(await denied.json()).toEqual(await missing.json())
  })

  it.each(Object.keys(reads))('is told nothing about the page on %s', async (route) => {
    const call = reads[route] as (pageId: string, who: string) => Promise<Response>
    const text = await (await call(hiddenPage, 'actor-view')).text()
    expect(text).not.toContain('Hidden page')
    expect(text).not.toContain(hiddenPage)
  })
})

describe('a page that does not exist', () => {
  it.each(Object.keys(reads))('answers 404 on %s', async (route) => {
    const call = reads[route] as (pageId: string, who: string) => Promise<Response>
    const res = await call(MISSING, 'actor-view')
    expect(res.status).toBe(404)
    expect(((await res.json()) as { detail?: { code?: string } }).detail?.code).toBe('not_found')
  })
})

describe('the install owner', () => {
  it.each(Object.keys(reads))('still gets the answer on %s', async (route) => {
    const call = reads[route] as (pageId: string, who: string) => Promise<Response>
    const res = await call(hiddenPage, 'owner')
    expect(res.status).toBe(200)
  })
})
