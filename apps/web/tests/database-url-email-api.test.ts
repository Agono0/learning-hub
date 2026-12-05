/**
 * A url and an email property can be added and written through the real routes, and the stored
 * cell reads back (the picker in DatabaseWorkspace offers every PROPERTY_TYPES entry but title).
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'urlemail-api-')), 'db.sqlite')

let dbm: typeof import('@learning-hub/db')
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  root: typeof import('@/server/handlers/databases/route')
  props: typeof import('@/server/handlers/databases/[id]/properties/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
  row: typeof import('@/server/handlers/databases/[id]/rows/[rowId]/route')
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
  dbm = await import('@learning-hub/db')
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    root: await import('@/server/handlers/databases/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    row: await import('@/server/handlers/databases/[id]/rows/[rowId]/route'),
  }
})

it.each([
  ['url', 'https://example.com/a'],
  ['email', 'nour@example.com'],
] as const)('adds a %s property and stores a cell in it', async (type, value) => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'UrlEmail' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const db = (await (await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'T' }))).json())
    .database
  const row = (
    await (
      await H.rows.POST(req(`databases/${db.id}/rows?${scope}`, 'POST', { title: 'R' }), ctx(db.id))
    ).json()
  ).row
  const added = await H.props.POST(
    req(`databases/${db.id}/properties?${scope}`, 'POST', { action: 'add', name: 'P', type }),
    ctx(db.id),
  )
  expect(added.status).toBe(200)
  const prop = dbm.getStoredDatabase(db.id, w.id).properties.find((p) => p.type === type)!
  const write = await H.row.PATCH(
    req(`databases/${db.id}/rows/${row.id}?${scope}`, 'PATCH', {
      action: 'cell',
      propertyId: prop.id,
      value,
    }),
    { params: Promise.resolve({ id: db.id, rowId: row.id }) },
  )
  expect(write.status).toBe(200)
  const stored = dbm.getStoredDatabase(db.id, w.id).rows.find((r) => r.id === row.id)!
  expect(JSON.stringify(stored)).toContain(value)
})
