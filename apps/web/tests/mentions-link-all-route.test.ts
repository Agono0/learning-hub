/**
 * /api/pages/:id/mentions/link-all (spec 05 KNW-311 rule 2 and rule 7), against an isolated temp
 * database: no session is refused before the body is read, an owner session links the whole list in
 * one call and gets the counts back, and a body over the cap is refused.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-linkall-')), 'api.db')

let route: typeof import('@/server/handlers/pages/[id]/mentions/link-all/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/pages/[id]/mentions/link-all/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const seed = () => {
  const workspace = dbm.createPageWorkspace('Mentions')
  const target = dbm.createStoredPage({ workspaceId: workspace.id, title: 'Memory', markdown: 'x' })
  const source = dbm.createStoredPage({
    workspaceId: workspace.id,
    title: 'Journal',
    markdown: 'Studied memory today.',
  })
  return { workspace, target, source }
}

const post = (
  id: string,
  workspaceId: string,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  new Request(
    `http://localhost:3000/api/pages/${id}/mentions/link-all?workspaceId=${workspaceId}`,
    {
      method: 'POST',
      headers: { ...HEADERS, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    },
  )

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

describe('identity', () => {
  it('refuses a link-all with no session before it reads the body', async () => {
    const { workspace, target } = seed()
    const res = await route.POST(post(target.id, workspace.id, { items: [] }), ctx(target.id))
    expect(res.status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  it('pairs an owner and keeps the session cookie', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(res.status).toBe(201)
    cookie = res.headers.get('set-cookie')!.split(';')[0]!
  })

  it('links the whole list in one call and reports the count', async () => {
    const { workspace, target, source } = seed()
    const found = dbm.storedUnlinkedMentions(target.id, workspace.id)
    expect(found.length).toBeGreaterThan(0)
    const res = await route.POST(
      post(
        target.id,
        workspace.id,
        {
          items: found.map((m) => ({ blockId: m.blockId, index: m.index, match: m.match })),
        },
        { cookie },
      ),
      ctx(target.id),
    )
    expect(res.status).toBe(200)
    const out = await res.json()
    expect(out.linked).toBe(found.length)
    expect(out.skipped).toEqual([])
    expect(out.sourcePages).toEqual([source.id])
    expect(dbm.storedUnlinkedMentions(target.id, workspace.id)).toEqual([])
  })

  it('skips a mention on a locked page and links the rest', async () => {
    const workspace = dbm.createPageWorkspace('Mentions locked')
    const target = dbm.createStoredPage({
      workspaceId: workspace.id,
      title: 'Memory',
      markdown: 'x',
    })
    const open = dbm.createStoredPage({
      workspaceId: workspace.id,
      title: 'Journal',
      markdown: 'Studied memory today.',
    })
    const locked = dbm.createStoredPage({
      workspaceId: workspace.id,
      title: 'Notes',
      markdown: 'Memory techniques work.',
    })
    dbm.updateStoredPage(locked.id, workspace.id, { locked: true })
    const found = dbm.storedUnlinkedMentions(target.id, workspace.id)
    const res = await route.POST(
      post(
        target.id,
        workspace.id,
        { items: found.map((m) => ({ blockId: m.blockId, index: m.index, match: m.match })) },
        { cookie },
      ),
      ctx(target.id),
    )
    expect(res.status).toBe(200)
    const out = await res.json()
    expect(out.linked).toBe(1)
    expect(out.skipped.map((s: { reason: string }) => s.reason)).toEqual(['locked'])
    expect(out.sourcePages).toEqual([open.id])
  })

  it('refuses a body over the cap and a body with an extra field', async () => {
    const { workspace, target } = seed()
    const items = Array.from({ length: 51 }, () => ({ blockId: 'b', index: 0, match: 'x' }))
    const over = await route.POST(
      post(target.id, workspace.id, { items }, { cookie }),
      ctx(target.id),
    )
    expect(over.status).toBe(400)
    const extra = await route.POST(
      post(target.id, workspace.id, { items: [], pageId: 'someone-else' }, { cookie }),
      ctx(target.id),
    )
    expect(extra.status).toBe(400)
  })
})
