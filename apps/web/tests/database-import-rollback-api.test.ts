/** DBS-314 import rollback and DBS-177 export audit through the scoped routes. */
import { type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-rollback-')), 'db.sqlite')
let H: RouteModules
let getStoredDatabase: typeof import('@learning-hub/db').getStoredDatabase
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
beforeAll(async () => {
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    importer: await import('@/server/handlers/databases/[id]/import/route'),
    transfer: await import('@/server/handlers/databases/import/route'),
    rollback: await import('@/server/handlers/databases/[id]/import/rollback/route'),
    exporter: await import('@/server/handlers/databases/[id]/export/route'),
    audit: await import('@/server/handlers/databases/[id]/export-audit/route'),
    row: await import('@/server/handlers/databases/[id]/rows/[rowId]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
  getStoredDatabase = (await import('@learning-hub/db')).getStoredDatabase
})

async function seeded(name: string) {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Reading' }))
  ).json()
  const input = {
    source: 'Title\nOne\nTwo',
    header: true,
    mapping: [d.properties[0].id],
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  const path = `databases/${d.id}/import?${scope}`
  const preview = await (await H.importer.POST(req(path, 'POST', input), ctx(d.id))).json()
  const commit = await (
    await H.importer.POST(
      req(path, 'POST', { ...input, fingerprint: preview.plan.fingerprint }),
      ctx(d.id),
    )
  ).json()
  return { scope, d, w, runId: commit.runId as string }
}
const undo = (s: { scope: string; d: { id: string } }, body: unknown) =>
  H.rollback.POST(req(`databases/${s.d.id}/import/rollback?${s.scope}`, 'POST', body), ctx(s.d.id))

it('lists the run and undoes exactly the imported rows', async () => {
  const s = await seeded('Rollback A')
  const list = await (
    await H.rollback.GET(req(`databases/${s.d.id}/import/rollback?${s.scope}`), ctx(s.d.id))
  ).json()
  expect(list.runs[0]).toMatchObject({ id: s.runId, rows: 2, status: 'available' })
  const res = await undo(s, { runId: s.runId })
  expect(res.status).toBe(200)
  expect((await res.json()).removedRows).toBe(2)
  const rows = getStoredDatabase(s.d.id, s.w.id).rows
  expect(rows.every((r) => r.deletedAt !== null)).toBe(true)
  // A second undo of the same run is refused.
  expect((await undo(s, { runId: s.runId })).status).toBe(400)
})

it('refuses while an imported row was edited, and skips it on request', async () => {
  const s = await seeded('Rollback B')
  const [first] = getStoredDatabase(s.d.id, s.w.id).rows
  await sleep(5)
  await H.row.PATCH(
    req(`databases/${s.d.id}/rows/${first.id}?${s.scope}`, 'PATCH', {
      action: 'cell',
      propertyId: s.d.properties[0].id,
      value: 'Edited',
    }),
    { params: Promise.resolve({ id: s.d.id, rowId: first.id }) },
  )
  const refused = await undo(s, { runId: s.runId })
  expect(refused.status).toBe(409)
  expect((await refused.json()).editedRowIds).toEqual([first.id])
  const skipped = await undo(s, { runId: s.runId, skipEdited: true })
  expect(skipped.status).toBe(200)
  const body = await skipped.json()
  expect(body).toMatchObject({ removedRows: 1, keptEditedRowIds: [first.id] })
  const live = getStoredDatabase(s.d.id, s.w.id).rows.filter((r) => r.deletedAt === null)
  expect(live.map((r) => r.id)).toEqual([first.id])
})

it('undoes a whole-database import and audits every export', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Rollback C' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const board = JSON.stringify({
    name: 'B',
    lists: [{ id: 'l', name: 'Todo' }],
    cards: [{ name: 'A', idList: 'l' }],
  })
  const made = await (
    await H.transfer.POST(
      req(`databases/import?${scope}`, 'POST', { kind: 'trello', source: board }),
    )
  ).json()
  const s = { scope, d: { id: made.databaseId } }
  for (const format of ['json', 'csv'])
    await H.exporter.GET(
      req(`databases/${made.databaseId}/export?${scope}&format=${format}`),
      ctx(made.databaseId),
    )
  const audit = await (
    await H.audit.GET(
      req(`databases/${made.databaseId}/export-audit?${scope}`),
      ctx(made.databaseId),
    )
  ).json()
  expect(audit.exports.map((e: { format: string }) => e.format).sort()).toEqual(['csv', 'json'])
  expect(audit.exports.every((e: { rowCount: number }) => e.rowCount === 1)).toBe(true)
  const res = await undo(s, { runId: made.runId })
  expect(res.status).toBe(200)
  expect((await res.json()).removedRows).toBe(1)
})
