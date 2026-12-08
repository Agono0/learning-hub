/**
 * The graph answer names only pages the reader may open, and their titles.
 *
 * Every node of `/api/links/query` is a page id and a title, and the walk reaches pages the reader
 * was never handed. The walk itself is unchanged, so a distance that passes through a page the
 * reader may not open is still the true distance; what the answer names is bounded by what the
 * reader may open.
 *
 * Driven through the real handler with real sessions: the install owner sees the whole path, and a
 * member sees the pages they may open at the same distances, with no id or title of the page they
 * may not.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-link-query-reader-')),
  'db.sqlite',
)

let W = ''
const ids: Record<string, string> = {}
const tokens: Record<string, string> = {}
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  query: typeof import('@/server/handlers/links/query/route')
}

interface Answer {
  nodes: { pageId: string; distance: number }[]
  titles: Record<string, string>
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
const answer = async (who: string): Promise<Answer> => {
  const res = await H.query.GET(
    req(`links/query?workspaceId=${W}&pageId=${ids.alpha}&direction=out&depth=3`, who),
  )
  expect(res.status).toBe(200)
  return (await res.json()) as Answer
}
const at = (a: Answer, pageId: string) => a.nodes.find((n) => n.pageId === pageId)?.distance

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    query: await import('@/server/handlers/links/query/route'),
  }
  W = (
    await (
      await H.workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'Link query' }),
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
  await make('alpha', 'Alpha')
  await make('bravo', 'Bravo')
  await make('charlie', 'Charlie')
  await make('delta', 'Delta')
  const link = async (key: string, target: string) =>
    H.detail.PATCH(
      new Request(`http://localhost/api/pages/${ids[key]}?workspaceId=${W}`, {
        method: 'PATCH',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ markdown: `See [[${target}]]` }),
      }),
      ctx(ids[key] as string),
    )
  await link('alpha', 'Bravo')
  await link('bravo', 'Charlie')
  await link('charlie', 'Delta')
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-view', role: 'viewer' })
  tokens['actor-view'] = issueMemberSession({ workspaceId: W, principalId: 'actor-view' }).token
  setPageGrant({
    pageId: ids.charlie as string,
    principalId: 'actor-view',
    level: 'view',
    effect: 'deny',
  })
})

describe('the install owner', () => {
  it('sees the whole path, with its titles', async () => {
    const seen = await answer('owner')
    expect(at(seen, ids.bravo as string)).toBe(1)
    expect(at(seen, ids.charlie as string)).toBe(2)
    expect(at(seen, ids.delta as string)).toBe(3)
    expect(seen.titles[ids.charlie as string]).toBe('Charlie')
  })
})

describe('a member who may open two of the three pages', () => {
  it('names the pages they may open at the distances the graph has', async () => {
    const seen = await answer('actor-view')
    expect(at(seen, ids.bravo as string)).toBe(1)
    // Delta is three links away through Charlie: the walk still runs, so the distance is the true one.
    expect(at(seen, ids.delta as string)).toBe(3)
  })

  it('names no page they may not open, in the nodes or in the titles', async () => {
    const seen = await answer('actor-view')
    expect(seen.nodes.map((n) => n.pageId)).not.toContain(ids.charlie)
    expect(Object.keys(seen.titles)).not.toContain(ids.charlie)
    expect(Object.values(seen.titles)).not.toContain('Charlie')
  })

  it('sends nothing about that page over the wire', async () => {
    const res = await H.query.GET(
      req(`links/query?workspaceId=${W}&pageId=${ids.alpha}&direction=out&depth=3`, 'actor-view'),
    )
    const text = await res.text()
    expect(text).not.toContain(ids.charlie as string)
    expect(text).not.toContain('Charlie')
  })
})
