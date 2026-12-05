/**
 * Duplicate API (spec 04.40 PGS-510, PGS-514): POST /api/pages/[id]/duplicate needs a principal,
 * copies after the original with a Copy name, takes children only when asked, and refuses a
 * missing page or target with a code.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-dup-api-')), 'dup.db')

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAX'
const q = `?workspaceId=${WS}`

type Route = typeof import('../src/server/handlers/pages/[id]/duplicate/route')
let route: Route
let owner: TestOwner
let rootId: string
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/pages/[id]/duplicate/route')
  owner = await makeTestOwner()
  db.db.insert(db.pageWorkspaces).values({ id: WS, name: 'Dup API', createdAt: Date.now() }).run()
  rootId = db.createStoredPage({ workspaceId: WS, title: 'Plan', markdown: 'Body' }).id
  db.createStoredPage({ workspaceId: WS, title: 'Kid', parentId: rootId, markdown: 'k' })
})

const post = (id: string, json: unknown) =>
  route.POST(owner.request(`/api/pages/${id}/duplicate${q}`, { method: 'POST', json }), ctx(id))

describe('Duplicate API', () => {
  it('requires a principal', async () => {
    const res = await route.POST(
      new Request(`http://localhost/api/pages/${rootId}/duplicate${q}`, {
        method: 'POST',
        headers: { host: 'localhost' },
        body: '{}',
      }),
      ctx(rootId),
    )
    expect(res.status).toBe(401)
  })

  it('duplicates with a Copy name and children only when asked', async () => {
    const one = await post(rootId, {})
    expect(one.status).toBe(201)
    expect(await one.json()).toMatchObject({ ok: true, title: 'Plan Copy', copied: 1 })
    const deep = await post(rootId, { withChildren: true, copyWord: 'Copy' })
    expect(deep.status).toBe(201)
    expect(await deep.json()).toMatchObject({ title: 'Plan Copy 2', copied: 2 })
  })

  it('refuses a missing page or target with a code', async () => {
    const missing = await post('nope', {})
    expect(missing.status).toBe(404)
    // pageScope checks page access before the handler runs, so a missing page is refused there with
    // the shared page error shape (detail.code), the same as every other /api/pages/[id] route.
    expect(((await missing.json()) as { detail: { code: string } }).detail.code).toBe('not_found')
    const target = await post(rootId, { targetParentId: 'gone' })
    expect(target.status).toBe(404)
    expect(((await target.json()) as { code: string }).code).toBe('target-not-found')
  })
})
