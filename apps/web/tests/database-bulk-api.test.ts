import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
import {
  toggleRowSelection,
  selectVisibleRows,
  hiddenSelectedCount,
} from '@/lib/database-selection'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'bulk-api-')), 'db.sqlite')
let H: {
  export: typeof import('@/server/handlers/databases/[id]/export/route')
  views: typeof import('@/server/handlers/databases/[id]/views/route')
  root: typeof import('@/server/handlers/databases/route')
  bulk: typeof import('@/server/handlers/databases/[id]/bulk/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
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
    export: await import('@/server/handlers/databases/[id]/export/route'),
    views: await import('@/server/handlers/databases/[id]/views/route'),
    root: await import('@/server/handlers/databases/route'),
    bulk: await import('@/server/handlers/databases/[id]/bulk/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
it('supports range/current-window snapshots, hidden counts and bounded unique selection', () => {
  let selection = toggleRowSelection({ ids: [], anchor: null }, 'a', ['a', 'b', 'c'])
  selection = toggleRowSelection(selection, 'c', ['a', 'b', 'c'], true)
  expect(selection.ids).toEqual(['a', 'b', 'c'])
  expect(hiddenSelectedCount(selection.ids, ['b'])).toBe(2)
  expect(selectVisibleRows(selection, ['b'], false).ids).toEqual(['a', 'c'])
  expect(() =>
    selectVisibleRows(
      selection,
      Array.from({ length: 101 }, (_, i) => String(i)),
      true,
    ),
  ).toThrow()
})
it('previews/commits exact ids, trashes/restores page operations and supports one-use undo', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Bulk API' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Bulk' }))
  ).json()
  const { row } = await (
    await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'Row' }), ctx(d.id))
  ).json()
  const input = { rowIds: [row.id], change: { kind: 'trash' } }
  const response = await H.bulk.POST(
    req(`databases/${d.id}/bulk?${scope}`, 'POST', input),
    ctx(d.id),
  )
  expect(response.status).toBe(200)
  const preview = await response.json()
  expect(preview.committed).toBe(false)
  const commit = await H.bulk.POST(
    req(`databases/${d.id}/bulk?${scope}`, 'POST', {
      ...input,
      fingerprint: preview.plan.fingerprint,
    }),
    ctx(d.id),
  )
  const result = await commit.json()
  expect(commit.status).toBe(200)
  expect(result.undoToken).toBeTruthy()
  const trash = await (await H.bulk.GET(req(`databases/${d.id}/bulk?${scope}`), ctx(d.id))).json()
  expect(trash.rows[0].id).toBe(row.id)
  expect(
    (
      await H.bulk.POST(
        req(`databases/${d.id}/bulk?${scope}`, 'POST', { undoToken: result.undoToken }),
        ctx(d.id),
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await H.bulk.POST(
        req(`databases/${d.id}/bulk?${scope}`, 'POST', { undoToken: result.undoToken }),
        ctx(d.id),
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await H.bulk.POST(
        req(`databases/${d.id}/bulk?${scope}`, 'POST', {
          ...input,
          rowIds: Array(101).fill(row.id),
        }),
        ctx(d.id),
      )
    ).status,
  ).toBe(400)
  expect((await H.bulk.GET(req(`databases/${d.id}/bulk`), ctx(d.id))).status).toBe(400)
})
const transport = vi.hoisted(() => ({ send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: vi.fn(), apiSend: transport.send }))
it('uses shared native/browser transport for mutation and undo', async () => {
  const { bulkDatabase } = await import('@/lib/databases-api')
  await bulkDatabase('d', 'w', { rowIds: ['r'], change: { kind: 'trash' } }, 'snapshot')
  expect(transport.send).toHaveBeenCalledWith('/api/databases/d/bulk?workspaceId=w', 'POST', {
    rowIds: ['r'],
    change: { kind: 'trash' },
    fingerprint: 'snapshot',
  })
  await bulkDatabase('d', 'w', { undoToken: 'receipt' })
  expect(transport.send).toHaveBeenCalledWith('/api/databases/d/bulk?workspaceId=w', 'POST', {
    undoToken: 'receipt',
  })
})
it('selected export includes an explicit hidden row and rejects a foreign snapshot', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(
      req('workspaces', 'POST', { action: 'create', name: 'Selected export' }),
    )
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Export' }))
  ).json()
  const rows = []
  for (const title of ['Selected', 'Not selected'])
    rows.push(
      (
        await (
          await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title }), ctx(d.id))
        ).json()
      ).row,
    )
  const view = d.views[0]
  view.config.filter = {
    op: 'and',
    items: [{ propertyId: d.properties[0].id, operator: 'contains', value: 'Missing' }],
  }
  await H.views.POST(
    req(`databases/${d.id}/views?${scope}`, 'POST', {
      action: 'update',
      view: {
        id: view.id,
        name: view.name,
        layout: view.layout,
        position: view.position,
        config: view.config,
      },
    }),
    ctx(d.id),
  )
  for (const format of ['csv', 'markdown']) {
    const response = await H.export.GET(
      req(`databases/${d.id}/export?${scope}&format=${format}&rowId=${rows[0].id}`),
      ctx(d.id),
    )
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text).toContain('Selected')
    expect(text).not.toContain('Not selected')
  }
  const refused = await H.export.GET(
    req(`databases/${d.id}/export?${scope}&format=csv&rowId=${rows[0].id}&rowId=${rows[0].id}`),
    ctx(d.id),
  )
  expect(refused.status).toBe(400)
})
