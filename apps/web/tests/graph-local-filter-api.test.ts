/**
 * Graph local view, filter query and preset routes (spec 05.47 KNW-600, 05.22 KNW-360/363/364).
 * Handler integration tests over a real database: pages are created through the pages routes and
 * linked with wikilinks, so the graph the routes read is the stored one.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphlocal-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  local: typeof import('@/server/handlers/graph/local/route')
  query: typeof import('@/server/handlers/graph/query/route')
  presets: typeof import('@/server/handlers/graph/presets/route')
  preset: typeof import('@/server/handlers/graph/presets/[id]/route')
  scope: typeof import('@/server/handlers/graph/presets/[id]/scope/route')
  copy: typeof import('@/server/handlers/graph/presets/[id]/copy/route')
  def: typeof import('@/server/handlers/graph/presets/[id]/default/route')
}

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    local: await import('@/server/handlers/graph/local/route'),
    query: await import('@/server/handlers/graph/query/route'),
    presets: await import('@/server/handlers/graph/presets/route'),
    preset: await import('@/server/handlers/graph/presets/[id]/route'),
    scope: await import('@/server/handlers/graph/presets/[id]/scope/route'),
    copy: await import('@/server/handlers/graph/presets/[id]/copy/route'),
    def: await import('@/server/handlers/graph/presets/[id]/default/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  const a = await make('Alpha', 'start')
  const b = await make('Beta', 'middle')
  const c = await make('Gamma', 'end')
  // a -> b -> c chain through stored links.
  await H.detail.PATCH(
    req(`pages/${a.id}?${scope}`, 'PATCH', { markdown: `Link to [[${b.id}]]` }),
    ctx(a.id),
  )
  await H.detail.PATCH(
    req(`pages/${b.id}?${scope}`, 'PATCH', { markdown: `Link to [[${c.id}]]` }),
    ctx(b.id),
  )
  return { scope, a, b, c }
}

it('GET /api/graph/local returns the depth-limited neighbourhood with the focus marked', async () => {
  const { scope, a, b, c } = await setup('Local graph')
  const res = await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1`))
  expect(res.status).toBe(200)
  const body = await res.json()
  const ids = body.nodes.map((n: { id: string }) => n.id).sort()
  expect(ids).toEqual([a.id, b.id, c.id].sort())
  expect(body.nodes.find((n: { id: string }) => n.id === b.id).isFocus).toBe(true)
  expect(body.capped).toBe(false)
  // Direction incoming: only a links to b.
  const back = await (
    await H.local.GET(req(`graph/local?${scope}&noteId=${b.id}&depth=1&dir=incoming`))
  ).json()
  expect(back.nodes.map((n: { id: string }) => n.id).sort()).toEqual([a.id, b.id].sort())
})

it('GET /api/graph/local rejects depth 4 and a page from another workspace', async () => {
  const { scope, a } = await setup('Local graph errors')
  const bad = await H.local.GET(req(`graph/local?${scope}&noteId=${a.id}&depth=4`))
  expect(bad.status).toBe(400)
  const other = await setup('Other workspace')
  const leak = await H.local.GET(req(`graph/local?${scope}&noteId=${other.a.id}&depth=1`))
  expect([404, 400]).toContain(leak.status)
})

it('POST /api/graph/query filters nodes and keeps only both-ends edges', async () => {
  const { scope, a, b, c } = await setup('Query')
  const res = await H.query.POST(
    req(`graph/query?${scope}`, 'POST', {
      filter: {
        combine: 'all',
        conditions: [{ field: 'title', operator: 'contains', value: 'alph' }],
      },
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.matched).toEqual([a.id])
  expect(body.edges).toEqual([]) // b did not pass, so a-b is out (rule 7)
  expect(body.total).toBe(3)
  void b
  void c
  const invalid = await H.query.POST(
    req(`graph/query?${scope}`, 'POST', { filter: { combine: 'xor', conditions: [] } }),
  )
  expect(invalid.status).toBe(400)
  expect((await invalid.json()).problems[0].reason).toBe('bad-combine')
})

it('POST /api/graph/query applies group rules with first-match-wins legend counts', async () => {
  const { scope } = await setup('Groups')
  const res = await H.query.POST(
    req(`graph/query?${scope}`, 'POST', {
      filter: { combine: 'all', conditions: [] },
      groups: [
        {
          name: 'Linked',
          color: 'blue',
          combine: 'all',
          conditions: [{ field: 'linkCount', operator: 'atLeast', value: '1' }],
        },
        {
          name: 'Quiet',
          color: 'gray',
          combine: 'all',
          conditions: [{ field: 'linkCount', operator: 'atMost', value: '0' }],
        },
      ],
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  // The chain a -> b -> c links every page: Linked 3, Quiet 0, none unmatched.
  expect(body.groups).toEqual([
    { name: 'Linked', color: 'blue', code: 'B', count: 3 },
    { name: 'Quiet', color: 'gray', code: 'N', count: 0 },
  ])
})

it('presets: create, list, default, scope, copy and delete with owner rules', async () => {
  const { scope } = await setup('Presets')
  const filter = {
    combine: 'all',
    conditions: [{ field: 'tag', operator: 'contains', value: 'math' }],
  }
  const created = await H.presets.POST(
    req(`graph/presets?${scope}`, 'POST', { name: 'Math view', filter, depth: 2 }),
  )
  expect(created.status).toBe(201)
  const preset = (await created.json()).preset
  // LH-AUTH: the owner is the paired principal, not the pre-auth constant. Asserting 'local' here
  // would pass against a route that records nobody.
  expect(preset.ownerId).toBe(ownerActorId())

  const list = await (await H.presets.GET(req(`graph/presets?${scope}`))).json()
  expect(list.presets.map((p: { name: string }) => p.name)).toEqual(['Math view'])

  // Duplicate name is a 409.
  const dup = await H.presets.POST(
    req(`graph/presets?${scope}`, 'POST', { name: 'Math view', filter }),
  )
  expect(dup.status).toBe(409)

  // Default for the graph view.
  const d = await H.def.POST(
    req(`graph/presets/${preset.id}/default?${scope}`, 'POST', { kind: 'graph', on: true }),
    ctx(preset.id),
  )
  expect((await d.json()).preset.isDefaultGraph).toBe(true)

  // Share to the workspace; the change is audit-logged.
  const shared = await H.scope.PATCH(
    req(`graph/presets/${preset.id}/scope?${scope}`, 'PATCH', { scope: 'workspace' }),
    ctx(preset.id),
  )
  expect((await shared.json()).preset.scope).toBe('workspace')

  // Copy to own presets (same actor here, so the name must change to avoid the duplicate).
  const cp = await H.copy.POST(req(`graph/presets/${preset.id}/copy?${scope}`), ctx(preset.id))
  expect(cp.status).toBe(409) // same owner, same name -> name-taken, proving the copy path runs

  // Update then delete.
  const up = await H.preset.PATCH(
    req(`graph/presets/${preset.id}?${scope}`, 'PATCH', { name: 'Math view 2' }),
    ctx(preset.id),
  )
  expect((await up.json()).preset.name).toBe('Math view 2')
  const del = await H.preset.DELETE(req(`graph/presets/${preset.id}?${scope}`), ctx(preset.id))
  expect(del.status).toBe(204)
  const gone = await H.preset.PATCH(
    req(`graph/presets/${preset.id}?${scope}`, 'PATCH', { name: 'x' }),
    ctx(preset.id),
  )
  expect(gone.status).toBe(404)
})
