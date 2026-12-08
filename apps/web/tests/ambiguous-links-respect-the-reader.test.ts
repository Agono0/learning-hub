/**
 * The ambiguous-link list names only pages the reader may open, on both sides of a row.
 *
 * A row is two titles: the page the link is written in, and the pages it could mean. The list is
 * asked for the whole workspace as well as for one page, and the workspace-wide form names no page
 * for a route to check, so the list itself has to be bounded by what the reader may open.
 *
 * Driven through the real handler with real sessions: the install owner sees every row and every
 * candidate, a member who may open a page sees the rows and candidates that are theirs, and a
 * member who may not open a page is answered the 404 a missing page gets.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ambiguous-reader-')), 'db.sqlite')

let W = ''
const ids: Record<string, string> = {}
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  ambiguous: typeof import('@/server/handlers/links/ambiguous/route')
}

interface Row {
  sourcePageId: string
  title: string
  candidates: { pageId: string; title: string }[]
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
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const list = async (who: string, query = '') =>
  ((await (await H.ambiguous.GET(req(`links/ambiguous?workspaceId=${W}${query}`, who))).json())
    .links ?? []) as Row[]

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    ambiguous: await import('@/server/handlers/links/ambiguous/route'),
  }
  W = (
    await (
      await H.workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'Ambiguous links' }),
        }),
      )
    ).json()
  ).workspace.id
  const make = async (key: string, title: string) => {
    const page = (
      await (
        await H.pages.POST(
          new Request(`http://localhost/api/pages?workspaceId=${W}`, {
            method: 'POST',
            headers: { ...ownerHeaders(), 'content-type': 'application/json' },
            body: JSON.stringify({ title, markdown: 'text' }),
          }),
        )
      ).json()
    ).page
    ids[key] = page.id
  }
  await make('mercury1', 'Mercury')
  await make('mercury2', 'Mercury')
  await make('mercury3', 'Mercury')
  await make('sourceOpen', 'Source open')
  await make('sourceHidden', 'Source hidden')
  const link = async (key: string) =>
    H.detail.PATCH(
      new Request(`http://localhost/api/pages/${ids[key]}?workspaceId=${W}`, {
        method: 'PATCH',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ markdown: 'See [[Mercury]]' }),
      }),
      ctx(ids[key] as string),
    )
  await link('sourceOpen')
  await link('sourceHidden')
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-view', role: 'viewer' })
  tokens['actor-view'] = issueMemberSession({ workspaceId: W, principalId: 'actor-view' }).token
  // One candidate page and one source page that this member may not open.
  setPageGrant({
    pageId: ids.mercury3 as string,
    principalId: 'actor-view',
    level: 'view',
    effect: 'deny',
  })
  setPageGrant({
    pageId: ids.sourceHidden as string,
    principalId: 'actor-view',
    level: 'view',
    effect: 'deny',
  })
})

describe('the install owner', () => {
  it('sees both rows and every candidate', async () => {
    const rows = await list('owner')
    expect(rows.map((row) => row.sourcePageId).sort()).toEqual(
      [ids.sourceOpen, ids.sourceHidden].sort(),
    )
    for (const row of rows)
      expect(row.candidates.map((c) => c.pageId).sort()).toEqual(
        [ids.mercury1, ids.mercury2, ids.mercury3].sort(),
      )
  })
})

describe('a member who may open the pages', () => {
  it('sees only the row written in a page they may open', async () => {
    const rows = await list('actor-view')
    expect(rows.map((row) => row.sourcePageId)).toEqual([ids.sourceOpen])
  })

  it('sees only the candidates they may open, and the row stays a row', async () => {
    const [row] = await list('actor-view')
    expect(row?.candidates.map((c) => c.pageId).sort()).toEqual([ids.mercury1, ids.mercury2])
    expect(row?.title).toBe('Mercury')
  })

  it('names no page they may not open, anywhere in the answer', async () => {
    const text = await (
      await H.ambiguous.GET(req(`links/ambiguous?workspaceId=${W}`, 'actor-view'))
    ).text()
    expect(text).not.toContain(ids.mercury3 as string)
    expect(text).not.toContain(ids.sourceHidden as string)
  })

  it('still reads the list narrowed to a page they may open', async () => {
    const rows = await list('actor-view', `&pageId=${ids.sourceOpen}`)
    expect(rows.map((row) => row.sourcePageId)).toEqual([ids.sourceOpen])
  })
})

describe('a member naming a page they may not open', () => {
  it('is answered the 404 a missing page gets', async () => {
    const denied = await H.ambiguous.GET(
      req(`links/ambiguous?workspaceId=${W}&pageId=${ids.mercury3}`, 'actor-view'),
    )
    const missing = await H.ambiguous.GET(
      req(`links/ambiguous?workspaceId=${W}&pageId=01JQZ0000000000000000000A`, 'actor-view'),
    )
    expect(missing.status).toBe(404)
    expect(denied.status).toBe(404)
    expect(await denied.json()).toEqual(await missing.json())
  })
})
