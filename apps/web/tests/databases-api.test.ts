import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it, vi } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'databases-api-')), 'db.sqlite')
let H: {
  draftQuery: typeof import('@/server/handlers/databases/[id]/query/route')
  root: typeof import('@/server/handlers/databases/route')
  detail: typeof import('@/server/handlers/databases/[id]/route')
  properties: typeof import('@/server/handlers/databases/[id]/properties/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
  row: typeof import('@/server/handlers/databases/[id]/rows/[rowId]/route')
  views: typeof import('@/server/handlers/databases/[id]/views/route')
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
    draftQuery: await import('@/server/handlers/databases/[id]/query/route'),
    root: await import('@/server/handlers/databases/route'),
    detail: await import('@/server/handlers/databases/[id]/route'),
    properties: await import('@/server/handlers/databases/[id]/properties/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    row: await import('@/server/handlers/databases/[id]/rows/[rowId]/route'),
    views: await import('@/server/handlers/databases/[id]/views/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
it('serves scoped collections, typed rows and independently persisted view configurations', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'API DB' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const created = await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Reading' }))
  expect(created.status).toBe(201)
  const { database: d } = await created.json()
  expect((await H.root.GET(req('databases'))).status).toBe(400)
  expect(
    (await H.detail.GET(req(`databases/${d.id}?workspaceId=${'0'.repeat(26)}`), ctx(d.id))).status,
  ).toBe(403)
  const added = await H.properties.POST(
    req(`databases/${d.id}/properties?${scope}`, 'POST', {
      action: 'add',
      name: 'Score',
      type: 'number',
    }),
    ctx(d.id),
  )
  expect(added.status).toBe(200)
  const property = (await added.json()).database.properties.find(
    (p: { type: string }) => p.type === 'number',
  )
  const rowResponse = await H.rows.POST(
    req(`databases/${d.id}/rows?${scope}`, 'POST', {
      title: 'Arabic',
      values: { [property.id]: 0 },
    }),
    ctx(d.id),
  )
  expect(rowResponse.status).toBe(201)
  const { row } = await rowResponse.json(),
    rowCtx = { params: Promise.resolve({ id: d.id, rowId: row.id }) }
  expect(
    (
      await H.row.PATCH(
        req(`databases/${d.id}/rows/${row.id}?${scope}`, 'PATCH', {
          action: 'cell',
          propertyId: property.id,
          value: 'bad',
        }),
        rowCtx,
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await H.row.PATCH(
        req(`databases/${d.id}/rows/${row.id}?${scope}`, 'PATCH', {
          action: 'cell',
          propertyId: property.id,
          value: 7,
        }),
        rowCtx,
      )
    ).status,
  ).toBe(200)
  const query = await (
    await H.rows.GET(req(`databases/${d.id}/rows?${scope}&limit=1`), ctx(d.id))
  ).json()
  expect(query.total).toBe(1)
  expect(query.rows[0].values[property.id]).toBe(7)
  expect(
    (await H.rows.GET(req(`databases/${d.id}/rows?${scope}&limit=1001`), ctx(d.id))).status,
  ).toBe(400)
  expect(
    (
      await H.views.POST(
        req(`databases/${d.id}/views?${scope}`, 'POST', { action: 'delete', id: d.defaultViewId }),
        ctx(d.id),
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await H.views.POST(
        req(`databases/${d.id}/views?${scope}`, 'POST', {
          action: 'duplicate',
          id: d.defaultViewId,
        }),
        ctx(d.id),
      )
    ).status,
  ).toBe(200)
  expect(
    (await H.row.DELETE(req(`databases/${d.id}/rows/${row.id}?${scope}`, 'DELETE'), rowCtx)).status,
  ).toBe(200)
  expect(
    (await (await H.rows.GET(req(`databases/${d.id}/rows?${scope}`), ctx(d.id))).json()).total,
  ).toBe(0)
  expect(
    (
      await H.row.PATCH(
        req(`databases/${d.id}/rows/${row.id}?${scope}`, 'PATCH', { action: 'restore' }),
        rowCtx,
      )
    ).status,
  ).toBe(200)
  const detail = await (await H.detail.GET(req(`databases/${d.id}?${scope}`), ctx(d.id))).json()
  expect(detail.database.rows).toEqual([])
  expect(detail.rowCount).toBe(1)
})
it('rejects undeclared fields and invalid identities before mutation', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Strict DB' }))
  ).json()
  expect(
    (
      await H.root.POST(
        req(`databases?workspaceId=${w.id}`, 'POST', { title: 'Wrong', owner: 'foreign' }),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.detail.GET(req(`databases/invalid?workspaceId=${w.id}`), ctx('invalid'))).status,
  ).toBe(400)
})
const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))
it('uses native transport with explicit scope for reads and writes', async () => {
  const { databaseRequest } = await import('@/lib/databases-api')
  transport.get.mockResolvedValue({ rows: [] })
  transport.send.mockResolvedValue({})
  await databaseRequest('databases/collection/rows?limit=10', 'scope')
  expect(transport.get).toHaveBeenCalledWith(
    '/api/databases/collection/rows?limit=10&workspaceId=scope',
  )
  await databaseRequest('databases', 'scope', 'POST', { title: 'New' })
  expect(transport.send).toHaveBeenCalledWith('/api/databases?workspaceId=scope', 'POST', {
    title: 'New',
  })
})

it('queries temporary configs without persisting filters, and rejects invalid draft references', async () => {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Draft query' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Drafts' }))
  ).json()
  await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'Match' }), ctx(d.id))
  await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'Other' }), ctx(d.id))
  const config = {
    ...d.views[0].config,
    filter: {
      op: 'and',
      items: [{ propertyId: d.properties[0].id, operator: 'contains', value: 'Match' }],
    },
  }
  const response = await H.draftQuery.POST(
    req(`databases/${d.id}/query?${scope}`, 'POST', { viewId: d.defaultViewId, config, limit: 1 }),
    ctx(d.id),
  )
  expect(response.status).toBe(200)
  expect((await response.json()).total).toBe(1)
  const after = await (await H.detail.GET(req(`databases/${d.id}?${scope}`), ctx(d.id))).json()
  expect(after.database.views[0].config.filter.items).toEqual([])
  config.filter.items[0].propertyId = '0'.repeat(26)
  expect(
    (
      await H.draftQuery.POST(
        req(`databases/${d.id}/query?${scope}`, 'POST', { viewId: d.defaultViewId, config }),
        ctx(d.id),
      )
    ).status,
  ).toBe(404)
  expect(
    (
      await H.draftQuery.POST(
        req(`databases/${d.id}/query?${scope}`, 'POST', {
          viewId: d.defaultViewId,
          config: d.views[0].config,
          limit: 1001,
        }),
        ctx(d.id),
      )
    ).status,
  ).toBe(400)
})

it('saves a stored view through the strict API without leaking storage metadata', async () => {
  const { databaseViewPayload } = await import('@/lib/databases-api')
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Saved views' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Save contract' }))
  ).json()
  const stored = d.views[0]
  expect(stored.databaseId).toBe(d.id)
  const config = { ...stored.config, sorts: [{ propertyId: d.properties[0].id, direction: 'asc' }] }
  const response = await H.views.POST(
    req(`databases/${d.id}/views?${scope}`, 'POST', {
      action: 'update',
      view: databaseViewPayload({ ...stored, config }),
    }),
    ctx(d.id),
  )
  expect(response.status).toBe(200)
  const after = await (await H.detail.GET(req(`databases/${d.id}?${scope}`), ctx(d.id))).json()
  expect(after.database.views[0].config.sorts).toEqual(config.sorts)
})

it('shared config schema accepts bounded list/table but refuses extra settings', async () => {
  const { viewConfigInput } = await import('@/server/handlers/databases/route')
  const base = {
    version: 1,
    visiblePropertyIds: ['00000000000000000000000001'],
    filter: { op: 'and', items: [] },
    sorts: [],
    groupBy: null,
    showNewProperties: true,
  }
  expect(
    viewConfigInput.safeParse({
      ...base,
      list: { showPropertyIds: [], density: 'compact' },
      table: { columnWidths: {}, pinnedPropertyIds: [], rowHeight: 'default', wrapCells: false },
    }).success,
  ).toBe(true)
  expect(
    viewConfigInput.safeParse({
      ...base,
      list: { showPropertyIds: [], density: 'compact', extra: true },
    }).success,
  ).toBe(false)
})

it('creates a scoped template row with fresh body blocks, and refuses another workspace', async () => {
  const templates = await import('@/server/handlers/databases/[id]/row-templates/route')
  const { readPageBlocks } = await import('@learning-hub/db')
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Templates' }))
  ).json()
  const { database: d } = await (
    await H.root.POST(req(`databases?workspaceId=${w.id}`, 'POST', { title: 'Rows' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const made = await templates.POST(
    req(`databases/${d.id}/row-templates?${scope}`, 'POST', {
      name: 'Note',
      body: [{ id: 'original', type: 'paragraph', text: 'Template body' }],
    }),
    ctx(d.id),
  )
  expect(made.status).toBe(201)
  const { template } = await made.json()
  const response = await H.rows.POST(
    req(`databases/${d.id}/rows?${scope}`, 'POST', { title: 'Created', templateId: template.id }),
    ctx(d.id),
  )
  expect(response.status).toBe(201)
  const { row } = await response.json()
  const blocks = readPageBlocks(row.pageId)
  expect(blocks).toHaveLength(1)
  expect(blocks[0].id).not.toBe('original')
  expect(JSON.stringify(blocks[0].text)).toContain('Template body')
  expect(
    (
      await templates.GET(
        req(`databases/${d.id}/row-templates?workspaceId=${'0'.repeat(26)}`),
        ctx(d.id),
      )
    ).status,
  ).toBe(403)
})
