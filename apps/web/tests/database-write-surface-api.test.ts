/** DBS-464 rule 1: required and rules bite on commit surfaces only, never on the grid's drafts. */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'surface-api-')), 'db.sqlite')
let H: RouteModules
let dbm: typeof import('@learning-hub/db')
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
  dbm = await import('@learning-hub/db')
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})

async function setup() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Surface' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Surface' }))
  ).json()
  const add = (body: Record<string, unknown>) =>
    H.props.POST(req(`databases/${d.id}/properties?${scope}`, 'POST', body), ctx(d.id))
  await add({ action: 'add', name: 'Code', type: 'text', config: { required: true } })
  await add({
    action: 'add',
    name: 'Ref',
    type: 'text',
    config: { rules: [{ kind: 'min_length', value: 4 }] },
  })
  const state = () => dbm.getStoredDatabase(d.id, w.id)
  const [title, code, ref] = state().properties
  const post = (body: Record<string, unknown>) =>
    H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', body), ctx(d.id))
  return { w, d, scope, state, post, title, code, ref }
}

it('refuses an incomplete row on the default commit surface and names the property', async () => {
  const { post } = await setup()
  const res = await post({ title: 'A' })
  expect(res.status).toBe(400)
  const body = await res.json()
  expect(body.detail.code).toBe('required_missing')
  expect(body.error).toContain('Code')
})

it('saves the same incomplete row when the grid names itself a draft surface', async () => {
  const { post, state } = await setup()
  const res = await post({ title: 'A', surface: 'draft' })
  expect(res.status).toBe(201)
  const rows = state().rows
  expect(rows).toHaveLength(1)
  // The row exists and is still incomplete, which is what the grid marks.
  expect(rows[0]!.values[state().properties[1]!.id] ?? null).toBeNull()
})

it('accepts a complete row on commit', async () => {
  const { post, code } = await setup()
  const res = await post({ title: 'B', values: { [code.id]: 'X-1' } })
  expect(res.status).toBe(201)
})

it('refuses a rule violation on commit and accepts it on draft', async () => {
  const { post, code, ref } = await setup()
  const values = { [code.id]: 'X-1', [ref.id]: 'abc' }
  const refused = await post({ title: 'C', values })
  expect(refused.status).toBe(400)
  expect((await refused.json()).detail.code).toBe('rule_violation')
  const drafted = await post({ title: 'C', values, surface: 'draft' })
  expect(drafted.status).toBe(201)
})
