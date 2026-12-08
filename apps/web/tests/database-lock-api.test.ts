/**
 * The database structure lock over HTTP (DBS-090): an owner sets the level, a structure lock refuses
 * a new property while rows still save, and a full lock refuses the rows too.
 */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lock-api-')), 'db.sqlite')

let H: RouteModules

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
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    lock: await import('@/server/handlers/databases/[id]/lock/route'),
    props: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})

async function setup() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Lock' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Locked' }))
  ).json()
  const setLock = (level: string) =>
    H.lock.POST(req(`databases/${d.id}/lock?${scope}`, 'POST', { level }), ctx(d.id))
  const addProperty = () =>
    H.props.POST(
      req(`databases/${d.id}/properties?${scope}`, 'POST', {
        action: 'add',
        name: 'Qty',
        type: 'number',
      }),
      ctx(d.id),
    )
  const addRow = () =>
    H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'A' }), ctx(d.id))
  return { w, d, scope, setLock, addProperty, addRow }
}

it('starts open, and a structure lock refuses a property while rows still save', async () => {
  const { d, scope, setLock, addProperty, addRow } = await setup()

  const read = await H.lock.GET(req(`databases/${d.id}/lock?${scope}`), ctx(d.id))
  expect(read.status).toBe(200)
  expect((await read.json()).lock.level).toBe('open')

  expect((await addProperty()).status).toBeLessThan(300)

  const locked = await setLock('structure')
  expect(locked.status).toBeLessThan(300)
  expect((await locked.json()).lock.level).toBe('structure')

  const refusedProperty = await addProperty()
  expect(refusedProperty.status).toBe(409)
  expect(JSON.stringify(await refusedProperty.json())).toContain('locked')

  // Rows are still editable under a structure lock (DBS-090 rule 2).
  expect((await addRow()).status).toBeLessThan(300)
})

it('a full lock refuses the rows too, and opening it again lets them through', async () => {
  const { setLock, addRow } = await setup()
  expect((await setLock('full')).status).toBeLessThan(300)

  const refusedRow = await addRow()
  expect(refusedRow.status).toBe(409)
  expect(JSON.stringify(await refusedRow.json())).toContain('locked')

  expect((await setLock('open')).status).toBeLessThan(300)
  expect((await addRow()).status).toBeLessThan(300)
})

it('refuses a level it does not know', async () => {
  const { setLock } = await setup()
  expect((await setLock('half')).status).toBe(400)
})

it('refuses a lock read for a database that is not in the workspace named', async () => {
  // #8181: `databaseScope` answers for the workspace in the query string and never reads the
  // database row, so the handler has to bind the database to that workspace itself. Before this the
  // read took the id alone and answered 200 with another workspace's real level.
  const { d } = await setup()
  const other = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Other' }))
  ).json()
  const read = await H.lock.GET(
    req(`databases/${d.id}/lock?workspaceId=${other.workspace.id}`),
    ctx(d.id),
  )
  expect(read.status).toBe(404)
})
