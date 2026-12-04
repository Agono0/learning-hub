/**
 * DBS-120 rules 4 to 6 through the real route against a real SQLite file.
 *
 * No transport stub anywhere in this file: the components' tests mock `databases-api`, so they
 * prove the call shape and nothing about the server. This is the other half - a workspaceId in the
 * query string, a real row, and an answer that came out of storage. The bug that made this test
 * necessary: the components used to call these routes without `workspaceId`, which the route reads
 * from the query string, so every call would have answered 400 in the app while the mocked tests
 * stayed green.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'relations-api-')), 'db.sqlite')

let dbm: typeof import('@learning-hub/db')
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  root: typeof import('@/server/handlers/databases/route')
  props: typeof import('@/server/handlers/databases/[id]/properties/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
  row: typeof import('@/server/handlers/databases/[id]/rows/[rowId]/route')
  relations: typeof import('@/server/handlers/databases/[id]/relations/route')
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
const rowCtx = (id: string, rowId: string) => ({ params: Promise.resolve({ id, rowId }) })
const missingRow = '00000000000000000000000001'

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    root: await import('@/server/handlers/databases/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    row: await import('@/server/handlers/databases/[id]/rows/[rowId]/route'),
    relations: await import('@/server/handlers/databases/[id]/relations/route'),
  }
})

/** Two databases, a relation property pointing at the second, one linked row each. */
async function setup() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Relations' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const database = async (title: string) =>
    (await (await H.root.POST(req(`databases?${scope}`, 'POST', { title }))).json()).database
  const people = await database('People')
  const projects = await database('Projects')
  const addRow = async (databaseId: string, title: string) =>
    (
      await (
        await H.rows.POST(
          req(`databases/${databaseId}/rows?${scope}`, 'POST', { title }),
          ctx(databaseId),
        )
      ).json()
    ).row as { id: string; title: string }
  const nour = await addRow(people.id, 'Nour')
  const sami = await addRow(people.id, 'Sami')
  const launch = await addRow(projects.id, 'Launch')
  await H.props.POST(
    req(`databases/${projects.id}/properties?${scope}`, 'POST', {
      action: 'add',
      name: 'Owner',
      type: 'relation',
      config: { relationId: people.id, cardinality: 'many' },
    }),
    ctx(projects.id),
  )
  const propertyId = dbm
    .getStoredDatabase(projects.id, w.id)
    .properties.find((p) => p.type === 'relation')!.id
  const write = async (value: unknown) =>
    H.row.PATCH(
      req(`databases/${projects.id}/rows/${launch.id}?${scope}`, 'PATCH', {
        action: 'cell',
        propertyId,
        value,
      }),
      rowCtx(projects.id, launch.id),
    )
  return { w, scope, people, projects, nour, sami, launch, propertyId, write }
}

it('answers what points at a row, from stored cells and a real workspaceId', async () => {
  const { w, scope, people, projects, nour, launch, propertyId, write } = await setup()
  expect((await write([nour.id])).status).toBe(200)
  const res = await H.relations.GET(
    req(
      `databases/${projects.id}/relations?${scope}&propertyId=${propertyId}&targetRowId=${nour.id}`,
    ),
    ctx(projects.id),
  )
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ sources: [launch.id] })
  // The same question with nothing linked is an empty list, not an error.
  const other = await H.relations.GET(
    req(
      `databases/${projects.id}/relations?${scope}&propertyId=${propertyId}&targetRowId=${missingRow}`,
    ),
    ctx(projects.id),
  )
  expect(await other.json()).toEqual({ sources: [] })
  expect(dbm.getStoredDatabase(people.id, w.id).rows.length).toBe(2)
})

it('refuses the read without a workspaceId, which is what the components used to omit', async () => {
  const { projects, nour, propertyId } = await setup()
  const res = await H.relations.GET(
    req(`databases/${projects.id}/relations?propertyId=${propertyId}&targetRowId=${nour.id}`),
    ctx(projects.id),
  )
  expect(res.status).toBe(400)
})

/** Trash the linked person, which is what turns a stored reference into a dangling one. */
async function dangling(scope: string, peopleId: string, nourId: string) {
  const res = await H.row.DELETE(
    req(`databases/${peopleId}/rows/${nourId}?${scope}`, 'DELETE'),
    rowCtx(peopleId, nourId),
  )
  expect(res.status).toBe(200)
}

const repair = (
  scope: string,
  projectsId: string,
  body: { propertyId: string; rowId: string; danglingId: string; replacement: string | null },
) =>
  H.relations.POST(req(`databases/${projectsId}/relations?${scope}`, 'POST', body), ctx(projectsId))

it('repairs a dangling reference by pointing it at a live row', async () => {
  const { w, scope, people, projects, nour, sami, launch, propertyId, write } = await setup()
  expect((await write([nour.id])).status).toBe(200)
  await dangling(scope, people.id, nour.id)
  const pointed = await repair(scope, projects.id, {
    propertyId,
    rowId: launch.id,
    danglingId: nour.id,
    replacement: sami.id,
  })
  expect(pointed.status).toBe(200)
  expect(await pointed.json()).toEqual({ value: [sami.id] })
  expect(
    dbm.getStoredDatabase(projects.id, w.id).rows.find((r) => r.id === launch.id)!.values[
      propertyId
    ],
  ).toEqual([sami.id])
  // The reverse side now names the same row for the person the cell points at.
  const sources = await H.relations.GET(
    req(
      `databases/${projects.id}/relations?${scope}&propertyId=${propertyId}&targetRowId=${sami.id}`,
    ),
    ctx(projects.id),
  )
  expect(await sources.json()).toEqual({ sources: [launch.id] })
})

it('repairs a dangling reference by dropping it', async () => {
  const { w, scope, people, projects, nour, launch, propertyId, write } = await setup()
  expect((await write([nour.id])).status).toBe(200)
  await dangling(scope, people.id, nour.id)
  const dropped = await repair(scope, projects.id, {
    propertyId,
    rowId: launch.id,
    danglingId: nour.id,
    replacement: null,
  })
  expect(dropped.status).toBe(200)
  expect(await dropped.json()).toEqual({ value: [] })
  expect(
    dbm.getStoredDatabase(projects.id, w.id).rows.find((r) => r.id === launch.id)!.values[
      propertyId
    ],
  ).toEqual([])
})

it('refuses to save a target that is not a live row instead of creating a dangling reference', async () => {
  const { scope, projects, launch, propertyId } = await setup()
  const res = await H.relations.PUT(
    req(`databases/${projects.id}/relations?${scope}`, 'PUT', {
      propertyId,
      rowId: launch.id,
      targetIds: [missingRow],
    }),
    ctx(projects.id),
  )
  expect(res.status).toBe(400)
  const body = JSON.stringify(await res.json())
  expect(body).toContain('not_a_live_row')
  expect(body).toContain(missingRow)
})
