/** DBS-172 rule 5: row page bodies travel inside the JSON export and come back on import. */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-bodies-')), 'db.sqlite')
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
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    importer: await import('@/server/handlers/databases/[id]/import/route'),
    transfer: await import('@/server/handlers/databases/import/route'),
    exporter: await import('@/server/handlers/databases/[id]/export/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
  dbm = await import('@learning-hub/db')
})
const block = (id: string, text: string, deletedAt: number | null = null) => ({
  id,
  pageId: 'old-page',
  parentId: null,
  position: 'a' + id,
  createdAt: 1,
  updatedAt: 1,
  deletedAt,
  type: 'paragraph',
  props: {},
  text: [{ t: text }],
})
it('round trips a row body and drops deleted blocks and bad bodies', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Bodies' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Notes' }))
  ).json()
  const input = {
    source: 'Title\nWith body',
    header: true,
    mapping: [d.properties[0].id],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  const path = `databases/${d.id}/import?${scope}`
  const preview = await (await H.importer.POST(req(path, 'POST', input), ctx(d.id))).json()
  await H.importer.POST(
    req(path, 'POST', { ...input, fingerprint: preview.plan.fingerprint }),
    ctx(d.id),
  )
  const [row] = dbm.getStoredDatabase(d.id, w.id).rows
  // Raw SQL on the client handle: the schema sub-path is not typed for the web app.
  dbm
    .getDb()
    .$client.prepare('UPDATE workspace_page_bodies SET blocks = ? WHERE page_id = ?')
    .run(
      JSON.stringify([
        block('01HZZZZZZZZZZZZZZZZZZZZZ01', 'hello body'),
        block('01HZZZZZZZZZZZZZZZZZZZZZ02', 'gone', 5),
      ]),
      row.pageId,
    )
  const file = await (
    await H.exporter.GET(req(`databases/${d.id}/export?${scope}&format=json`), ctx(d.id))
  ).text()
  const doc = JSON.parse(file)
  expect(doc.rows[0].body).toHaveLength(1)
  expect(JSON.stringify(doc.rows[0].body)).toContain('hello body')
  expect(JSON.stringify(doc.rows[0].body)).not.toContain('gone')
  const made = await (
    await H.transfer.POST(req(`databases/import?${scope}`, 'POST', { kind: 'json', source: file }))
  ).json()
  const [copy] = dbm.getStoredDatabase(made.databaseId, w.id).rows
  const raw = dbm
    .getDb()
    .$client.prepare('SELECT blocks FROM workspace_page_bodies WHERE page_id = ?')
    .get(copy.pageId) as { blocks: string }
  const stored = { blocks: JSON.parse(raw.blocks) as unknown[] }
  expect(stored.blocks).toHaveLength(1)
  expect((stored.blocks[0] as { pageId: string }).pageId).toBe(copy.pageId)
  expect(JSON.stringify(stored.blocks)).toContain('hello body')
  // A body that is not a list of objects is refused and nothing is created.
  doc.rows[0].body = ['nope']
  const bad = await H.transfer.POST(
    req(`databases/import?${scope}`, 'POST', { kind: 'json', source: JSON.stringify(doc) }),
  )
  expect(bad.status).toBe(400)
})
