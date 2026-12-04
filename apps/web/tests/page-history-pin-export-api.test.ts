import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historypinexport-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string; version: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pin: typeof import('@/server/handlers/pages/[id]/history/[version]/pin/route')
  exportRoute: typeof import('@/server/handlers/pages/[id]/history/[version]/export/route')
  registry: typeof import('@/hub/handlers-registry')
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
const ctx = (id: string, version = '1'): Ctx => ({ params: Promise.resolve({ id, version }) })
beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pin: await import('@/server/handlers/pages/[id]/history/[version]/pin/route'),
    exportRoute: await import('@/server/handlers/pages/[id]/history/[version]/export/route'),
    registry: await import('@/hub/handlers-registry'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'One' }))
  ).json()
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Two' }), ctx(page.id))
  return { scope, id: page.id as string }
}

it('exports a pinned version as JSON or Markdown without restoring it', async () => {
  const { scope, id } = await setup('History export')
  await H.pin.POST(req(`pages/${id}/history/1/pin?${scope}`, 'POST', { name: 'Start' }), ctx(id))

  const asJson = await H.exportRoute.GET(
    req(`pages/${id}/history/1/export?${scope}&format=json`),
    ctx(id),
  )
  expect(asJson.status).toBe(200)
  expect(asJson.headers.get('content-type')).toContain('application/json')
  expect(asJson.headers.get('content-disposition')).toContain('attachment')
  // HIS-027 rule 5: the name comes from core exportVersion: title slug plus version.
  expect(asJson.headers.get('content-disposition')).toContain('filename="history-export-v1.json"')
  const parsed = await asJson.json()
  expect(parsed.version).toBe(1)
  expect(parsed.pinned).toBe(true)
  expect(parsed.name).toBe('Start')
  expect(Array.isArray(parsed.blocks)).toBe(true)

  const asMd = await H.exportRoute.GET(
    req(`pages/${id}/history/1/export?${scope}&format=markdown`),
    ctx(id),
  )
  expect(asMd.status).toBe(200)
  expect(asMd.headers.get('content-type')).toContain('text/markdown')
  expect(asMd.headers.get('content-disposition')).toContain('filename="history-export-v1.md"')
  const markdown = await asMd.text()
  expect(markdown).toContain('One')
  expect(markdown).not.toContain('Two')
})

it('answers with the purge timing when a version is unpinned', async () => {
  const { scope, id } = await setup('History unpin timing')
  await H.pin.POST(req(`pages/${id}/history/1/pin?${scope}`, 'POST', { name: null }), ctx(id))
  const res = await H.pin.DELETE(req(`pages/${id}/history/1/pin?${scope}`, 'DELETE'), ctx(id))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.pinned).toBe(false)
  expect(body.purge.eligibleNow).toBe(false)
  expect(typeof body.purge.at).toBe('number')
})

it('requires the owner session on pin, unpin and export', async () => {
  const { scope, id } = await setup('History pin auth')
  const anonPin = await H.pin.POST(
    new Request(`http://localhost/api/pages/${id}/history/1/pin?${scope}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: null }),
    }),
    ctx(id),
  )
  expect(anonPin.status).toBe(401)
  const anonUnpin = await H.pin.DELETE(
    new Request(`http://localhost/api/pages/${id}/history/1/pin?${scope}`, { method: 'DELETE' }),
    ctx(id),
  )
  expect(anonUnpin.status).toBe(401)
  const anonExport = await H.exportRoute.GET(
    new Request(`http://localhost/api/pages/${id}/history/1/export?${scope}`),
    ctx(id),
  )
  expect(anonExport.status).toBe(401)
})
