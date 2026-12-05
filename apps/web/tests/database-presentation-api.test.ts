import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'presentation-api-')), 'db.sqlite')
it('saves strict table/list config, rejects invalid bounds and scopes queries', async () => {
  const W = await import('@/server/handlers/workspaces/route'),
    D = await import('@/server/handlers/databases/route'),
    V = await import('@/server/handlers/databases/[id]/views/route')
  const req = (path: string, body: unknown) =>
    Req('http://localhost/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const { workspace: w } = await (
      await W.POST(req('workspaces', { action: 'create', name: 'Presentation' }))
    ).json(),
    { database: d } = await (
      await D.POST(req('databases?workspaceId=' + w.id, { title: 'Presentation' }))
    ).json(),
    ctx = { params: Promise.resolve({ id: d.id }) },
    path = `databases/${d.id}/views?workspaceId=${w.id}`
  let response = await V.POST(
    req(path, { action: 'convert', id: d.views[0].id, layout: 'list' }),
    ctx,
  )
  expect(response.status).toBe(200)
  let saved = (await response.json()).database
  expect(saved.views[0].config.list.showPropertyIds).toEqual([])
  const view = {
    id: saved.views[0].id,
    name: saved.views[0].name,
    layout: saved.views[0].layout,
    position: saved.views[0].position,
    config: {
      ...saved.views[0].config,
      list: { density: 'compact', showPropertyIds: [] },
      table: {
        columnWidths: { [d.properties[0].id]: 600 },
        pinnedPropertyIds: [],
        rowHeight: 'tall',
        wrapCells: true,
      },
    },
  }
  const checked = await V.POST(req(path, { action: 'update', view }), ctx)
  expect(await checked.clone().text()).not.toContain('error')
  expect(checked.status).toBe(200)
  for (const width of [59, 601, 60.5])
    expect(
      (
        await V.POST(
          req(path, {
            action: 'update',
            view: {
              ...view,
              config: {
                ...view.config,
                table: { ...view.config.table, columnWidths: { [d.properties[0].id]: width } },
              },
            },
          }),
          ctx,
        )
      ).status,
    ).toBe(400)
  expect(
    (
      await V.POST(
        req(path, {
          action: 'update',
          view: { ...view, config: { ...view.config, list: { ...view.config.list, extra: true } } },
        }),
        ctx,
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await V.POST(
        req(path, {
          action: 'update',
          view: { ...view, config: { ...view.config, visiblePropertyIds: [] } },
        }),
        ctx,
      )
    ).status,
  ).toBe(400)
  expect((await V.POST(req(path.split('?')[0], { action: 'update', view }), ctx)).status).toBe(400)
  response = await V.POST(req(path, { action: 'convert', id: d.views[0].id, layout: 'table' }), ctx)
  saved = (await response.json()).database
  expect(saved.views[0].config.table.columnWidths[d.properties[0].id]).toBe(600)
  expect(saved.views[0].config.list.density).toBe('compact')
})
