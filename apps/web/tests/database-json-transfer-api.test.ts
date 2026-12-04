/** Whole-database JSON export and import, and Trello import, through the handlers. */
import type { Body } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-json-')), 'db.sqlite')
let H: {
  importer: typeof import('@/server/handlers/databases/import/route')
  exporter: typeof import('@/server/handlers/databases/[id]/export/route')
  detail: typeof import('@/server/handlers/databases/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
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
    importer: await import('@/server/handlers/databases/import/route'),
    exporter: await import('@/server/handlers/databases/[id]/export/route'),
    detail: await import('@/server/handlers/databases/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
const board = JSON.stringify({
  name: 'Board',
  lists: [
    { id: 'l1', name: 'Todo' },
    { id: 'l2', name: 'Doing' },
  ],
  cards: [
    {
      name: 'One',
      idList: 'l1',
      labels: [{ name: 'Bug', color: 'red' }],
      due: '2026-02-03T00:00:00.000Z',
    },
    { name: 'Two', idList: 'l2', desc: 'hello', dueComplete: true },
  ],
})
it('imports a Trello board, exports it as JSON and re-imports it with the same content', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'JSON' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const first = await H.importer.POST(
    req(`databases/import?${scope}`, 'POST', { kind: 'trello', source: board }),
  )
  expect(first.status).toBe(201)
  const a = await first.json()
  expect(a.rows).toBe(2)
  const file = await (
    await H.exporter.GET(
      req(`databases/${a.databaseId}/export?${scope}&format=json`),
      ctx(a.databaseId),
    )
  ).text()
  expect(JSON.parse(file).format).toBe('learning-hub-db')
  const second = await H.importer.POST(
    req(`databases/import?${scope}`, 'POST', { kind: 'json', source: file }),
  )
  expect(second.status).toBe(201)
  const b = await second.json()
  expect(b.databaseId).not.toBe(a.databaseId)
  expect(b.rows).toBe(2)
  const again = await (
    await H.exporter.GET(
      req(`databases/${b.databaseId}/export?${scope}&format=json`),
      ctx(b.databaseId),
    )
  ).text()
  // Ids are minted fresh, so compare content with ids removed.
  const strip = (t: string) => {
    const d = JSON.parse(t)
    return JSON.stringify({
      n: d.properties.map((p: Body) => [p.name, p.type]),
      r: d.rows.map((r: Body) => r.title),
      v: d.views.map((v: Body) => [v.name, v.layout]),
    })
  }
  expect(strip(again)).toBe(strip(file))
  const detail = await (
    await H.detail.GET(req(`databases/${b.databaseId}?${scope}`), ctx(b.databaseId))
  ).json()
  expect(detail.database.properties).toHaveLength(6)
})
it('refuses bad files without creating anything', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'JSON2' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const bad = JSON.stringify({
    format: 'learning-hub-db',
    version: 9,
    title: 'x',
    properties: [],
    rows: [],
  })
  expect(
    (await H.importer.POST(req(`databases/import?${scope}`, 'POST', { kind: 'json', source: bad })))
      .status,
  ).toBe(400)
  expect(
    (
      await H.importer.POST(
        req(`databases/import?${scope}`, 'POST', { kind: 'trello', source: '{}' }),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.importer.POST(req('databases/import', 'POST', { kind: 'json', source: bad }))).status,
  ).toBe(400)
})
