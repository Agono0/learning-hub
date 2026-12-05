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
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'timeline-api-')), 'db.sqlite')
it('queries saved and draft timeline settings through explicit scope, rejects invalid zones/windows and writes no draft', async () => {
  const W = await import('@/server/handlers/workspaces/route'),
    D = await import('@/server/handlers/databases/route'),
    P = await import('@/server/handlers/databases/[id]/properties/route'),
    V = await import('@/server/handlers/databases/[id]/views/route'),
    R = await import('@/server/handlers/databases/[id]/rows/route'),
    C = await import('@/server/handlers/databases/[id]/timeline/route')
  const req = (path: string, body: unknown) =>
    Req('http://localhost/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const { workspace: w } = await (
    await W.POST(req('workspaces', { action: 'create', name: 'Timeline' }))
  ).json()
  const { database: d } = await (
    await D.POST(req(`databases?workspaceId=${w.id}`, { title: 'Timeline' }))
  ).json()
  const ctx = { params: Promise.resolve({ id: d.id }) },
    path = `databases/${d.id}`,
    scope = `?workspaceId=${w.id}`
  const { database: withProperty } = await (
    await P.POST(
      req(path + '/properties' + scope, { action: 'add', name: 'When', type: 'date' }),
      ctx,
    )
  ).json()
  const propertyId = withProperty.properties.find((p: { type: string }) => p.type === 'date').id
  expect(
    (
      await V.POST(
        req(path + '/views' + scope, { action: 'convert', id: d.views[0].id, layout: 'timeline' }),
        ctx,
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await R.POST(
        req(path + '/rows' + scope, {
          title: 'Event',
          values: { [propertyId]: { start: '2026-12-01', hasTime: false } },
        }),
        ctx,
      )
    ).status,
  ).toBe(201)
  const input = {
    viewId: d.views[0].id,
    config: {
      ...d.views[0].config,
      timeline: { datePropertyId: propertyId, zoom: 'week', showToday: true },
    },
    from: '2026-12-01',
    until: '2026-12-02',
    timeZone: 'UTC',
  }
  const response = await C.POST(req(path + '/timeline' + scope, input), ctx)
  expect(response.status).toBe(200)
  expect((await response.json()).events[0].row.title).toBe('Event')
  expect((await C.POST(req(path + '/timeline', input), ctx)).status).toBe(400)
  const { workspace: other } = await (
    await W.POST(req('workspaces', { action: 'create', name: 'Other timeline' }))
  ).json()
  expect((await C.POST(req(path + '/timeline?workspaceId=' + other.id, input), ctx)).status).toBe(
    404,
  )
  expect(
    (
      await C.POST(
        req(path + '/timeline' + scope, {
          ...input,
          config: {
            ...input.config,
            timeline: { datePropertyId: d.properties[0].id, zoom: 'week', showToday: true },
          },
        }),
        ctx,
      )
    ).status,
  ).toBe(400)
  expect(
    (await C.POST(req(path + '/timeline' + scope, { ...input, timeZone: 'bad/zone' }), ctx)).status,
  ).toBe(400)
  expect(
    (await C.POST(req(path + '/timeline' + scope, { ...input, until: '2030-12-01' }), ctx)).status,
  ).toBe(400)
  expect(
    (await C.POST(req(path + '/timeline' + scope, { ...input, config: undefined }), ctx)).status,
  ).toBe(400)
})
