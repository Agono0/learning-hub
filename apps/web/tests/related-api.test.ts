/**
 * Related pages API (spec 04.36 PGS-470 to PGS-475): /api/pages/[id]/related, /related/hidden and
 * /relations. Every route needs a principal; a pin is symmetric by default and refuses a repeat,
 * a self pin, a missing page and the 31st pin with a code; a hidden relation leaves the panel and
 * comes back on restore; an unknown page answers 404 without confirming it exists elsewhere.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-related-api-')), 'related.db')
process.env.LEARNING_HUB_DB = tempDbFile

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAX'
const q = `?workspaceId=${WS}`

type Modules = {
  related: typeof import('../src/server/handlers/pages/[id]/related/route')
  hidden: typeof import('../src/server/handlers/pages/[id]/related/hidden/route')
  relations: typeof import('../src/server/handlers/pages/[id]/relations/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules
let owner: TestOwner

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

type PanelBody = {
  sections: Array<{ section: string; rows: Array<{ pageId: string; title: string }> }>
  empty: boolean
}

async function panel(pageId: string): Promise<PanelBody> {
  const res = await M.related.GET(owner.request(`/api/pages/${pageId}/related${q}`), ctx(pageId))
  expect(res.status).toBe(200)
  return (await res.json()) as PanelBody
}
const rowsOf = (body: PanelBody, section: string) =>
  body.sections.find((s) => s.section === section)?.rows.map((r) => r.pageId) ?? []

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const [related, hidden, relations] = await Promise.all([
    import('../src/server/handlers/pages/[id]/related/route'),
    import('../src/server/handlers/pages/[id]/related/hidden/route'),
    import('../src/server/handlers/pages/[id]/relations/route'),
  ])
  M = { related, hidden, relations, db }

  const runner = await import('../../../packages/db/src/migrations/runner')
  const migration = await import('../../../packages/db/src/migrations/203-page-relations')
  migration.pageRelationsMigration.up(runner.createMigrationContext(M.db.getRawDb()))

  owner = await makeTestOwner()

  const now = Date.now()
  M.db.db.insert(M.db.pageWorkspaces).values({ id: WS, name: 'Related API', createdAt: now }).run()
  const add = (id: string, title: string, parentId: string | null = null) =>
    M.db.db
      .insert(M.db.workspacePages)
      .values({
        id,
        workspaceId: WS,
        parentId,
        kind: 'doc',
        title,
        properties: {},
        position: 'a0',
        createdAt: now,
        updatedAt: now,
      })
      .run()
  add('hub', 'Hub')
  add('peer', 'Peer')
  add('sib-a', 'Sibling A', 'dir')
  add('sib-b', 'Sibling B', 'dir')
  for (let i = 0; i < 31; i++) add(`bulk-${i}`, `Bulk ${i}`)
})

describe('Related pages API', () => {
  it('requires a principal on every route', async () => {
    const bare = (path: string, init?: RequestInit) =>
      new Request(`http://localhost${path}`, { ...init, headers: { host: 'localhost' } })
    const responses = await Promise.all([
      M.related.GET(bare(`/api/pages/hub/related${q}`), ctx('hub')),
      M.hidden.GET(bare(`/api/pages/hub/related/hidden${q}`), ctx('hub')),
      M.hidden.POST(
        bare(`/api/pages/hub/related/hidden${q}`, {
          method: 'POST',
          body: JSON.stringify({ otherId: 'peer' }),
        }),
        ctx('hub'),
      ),
      M.hidden.DELETE(
        bare(`/api/pages/hub/related/hidden${q}&otherId=peer`, { method: 'DELETE' }),
        ctx('hub'),
      ),
      M.relations.POST(
        bare(`/api/pages/hub/relations${q}`, {
          method: 'POST',
          body: JSON.stringify({ otherId: 'peer' }),
        }),
        ctx('hub'),
      ),
      M.relations.DELETE(
        bare(`/api/pages/hub/relations${q}&otherId=peer`, { method: 'DELETE' }),
        ctx('hub'),
      ),
    ])
    for (const res of responses) expect(res.status).toBe(401)
  })

  it('answers the sibling section for a page with only neighbours', async () => {
    const body = await panel('sib-a')
    expect(rowsOf(body, 'same-parent')).toEqual(['sib-b'])
    const alone = await panel('peer')
    expect(alone.empty).toBe(false)
  })

  it('answers 404 for an unknown page', async () => {
    const res = await M.related.GET(owner.request(`/api/pages/nope/related${q}`), ctx('nope'))
    expect(res.status).toBe(404)
  })

  it('pins symmetrically and refuses a repeat, a self pin and a missing page', async () => {
    const pin = (pageId: string, json: unknown) =>
      M.relations.POST(
        owner.request(`/api/pages/${pageId}/relations${q}`, { method: 'POST', json }),
        ctx(pageId),
      )
    expect((await pin('hub', { otherId: 'sib-a' })).status).toBe(201)
    expect(rowsOf(await panel('sib-a'), 'pinned')).toEqual(['hub'])
    const again = await pin('hub', { otherId: 'sib-a' })
    expect(again.status).toBe(409)
    expect(((await again.json()) as { code: string }).code).toBe('exists')
    const self = await pin('hub', { otherId: 'hub' })
    expect(self.status).toBe(400)
    const missing = await pin('hub', { otherId: 'nope' })
    expect(missing.status).toBe(404)
  })

  it('refuses the 31st pin with a code', async () => {
    let last = 201
    let code = ''
    for (let i = 0; i < 31; i++) {
      const res = await M.relations.POST(
        owner.request(`/api/pages/peer/relations${q}`, {
          method: 'POST',
          json: { otherId: `bulk-${i}` },
        }),
        ctx('peer'),
      )
      last = res.status
      if (!res.ok) code = ((await res.json()) as { code: string }).code
    }
    expect(last).toBe(409)
    expect(code).toBe('limit')
  })

  it('unpins and answers 404 for a pin that is not there', async () => {
    const del = (otherId: string) =>
      M.relations.DELETE(
        owner.request(`/api/pages/hub/relations${q}&otherId=${otherId}`, { method: 'DELETE' }),
        ctx('hub'),
      )
    expect((await del('sib-a')).status).toBe(200)
    expect(rowsOf(await panel('hub'), 'pinned')).toEqual([])
    expect((await del('sib-a')).status).toBe(404)
  })

  it('hides a relation, lists it, and restores it', async () => {
    const hide = await M.hidden.POST(
      owner.request(`/api/pages/sib-a/related/hidden${q}`, {
        method: 'POST',
        json: { otherId: 'sib-b' },
      }),
      ctx('sib-a'),
    )
    expect(hide.status).toBe(200)
    expect(rowsOf(await panel('sib-a'), 'same-parent')).toEqual([])
    const list = await M.hidden.GET(
      owner.request(`/api/pages/sib-a/related/hidden${q}`),
      ctx('sib-a'),
    )
    const body = (await list.json()) as { hidden: Array<{ pageId: string; title: string }> }
    expect(body.hidden).toEqual([expect.objectContaining({ pageId: 'sib-b', title: 'Sibling B' })])
    const restore = await M.hidden.DELETE(
      owner.request(`/api/pages/sib-a/related/hidden${q}&otherId=sib-b`, { method: 'DELETE' }),
      ctx('sib-a'),
    )
    expect(restore.status).toBe(200)
    expect(rowsOf(await panel('sib-a'), 'same-parent')).toEqual(['sib-b'])
  })
})
