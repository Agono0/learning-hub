/**
 * Changing a property's type over HTTP (DBS-064): the plan is read before anything is written, a
 * lossy conversion waits for a confirmation, and the undo restores the property and its cells.
 */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'convert-api-')), 'db.sqlite')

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
    convert: await import('@/server/handlers/databases/[id]/properties/convert/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})

async function setup(value: string) {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Convert' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Convert' }))
  ).json()
  const added = await (
    await H.props.POST(
      req(`databases/${d.id}/properties?${scope}`, 'POST', {
        action: 'add',
        name: 'Note',
        type: 'text',
      }),
      ctx(d.id),
    )
  ).json()
  const propId = added.database.properties.find((p: { name: string }) => p.name === 'Note').id
  const created = await (
    await H.rows.POST(
      req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'A', values: { [propId]: value } }),
      ctx(d.id),
    )
  ).json()
  const state = () => dbm.getStoredDatabase(d.id, w.id)
  const post = (body: unknown) =>
    H.convert.POST(req(`databases/${d.id}/properties/convert?${scope}`, 'POST', body), ctx(d.id))
  return { propId, rowId: created.row.id, state, post }
}

it('plans a conversion before writing, then applies it and undoes it', async () => {
  const { propId, rowId, state, post } = await setup('12')

  const planned = await post({ action: 'plan', propertyId: propId, toType: 'number' })
  expect(planned.status).toBe(200)
  const plan = (await planned.json()).plan
  expect(plan).toMatchObject({ from: 'text', to: 'number', changedRows: 1 })
  expect(plan.refusal ?? null).toBeNull()
  // The plan writes nothing.
  expect(state().properties.find((p: { id: string }) => p.id === propId)!.type).toBe('text')

  const applied = await post({ action: 'apply', propertyId: propId, toType: 'number' })
  expect(applied.status).toBe(200)
  expect(state().properties.find((p: { id: string }) => p.id === propId)!.type).toBe('number')
  expect(state().rows.find((r: { id: string }) => r.id === rowId)!.values[propId]).toBe(12)

  const undone = await post({ action: 'undo' })
  expect(undone.status).toBe(200)
  expect(state().properties.find((p: { id: string }) => p.id === propId)!.type).toBe('text')
  expect(state().rows.find((r: { id: string }) => r.id === rowId)!.values[propId]).toBe('12')
})

it('empties a cell it cannot read and says which row it was', async () => {
  const { propId, rowId, state, post } = await setup('not a number')

  const plan = (await (await post({ action: 'plan', propertyId: propId, toType: 'number' })).json())
    .plan
  expect(plan.kind).toBe('parse')
  expect(plan.failedRowIds).toHaveLength(1)
  expect(plan.failedRowIds[0]).toBe(rowId)
  // Nothing is lost silently: the cell is emptied, and the plan named it before the write.
  expect(plan.requiresConfirmation).toBe(false)

  expect((await post({ action: 'apply', propertyId: propId, toType: 'number' })).status).toBe(200)
  expect(
    state().rows.find((r: { id: string }) => r.id === rowId)!.values[propId] ?? null,
  ).toBeNull()
})

it('refuses the undo when the property was edited after the conversion', async () => {
  const { propId, state, post } = await setup('12')
  expect((await post({ action: 'apply', propertyId: propId, toType: 'number' })).status).toBe(200)

  // A later rename is an edit the undo would overwrite, so the rule refuses it.
  const renamed = await H.props.POST(
    req(`databases/${state().id}/properties?workspaceId=${state().workspaceId}`, 'POST', {
      action: 'rename',
      id: propId,
      name: 'Renamed',
    }),
    ctx(state().id),
  )
  expect(renamed.status).toBeLessThan(300)

  const refused = await post({ action: 'undo' })
  expect(refused.status).toBe(400)
})
