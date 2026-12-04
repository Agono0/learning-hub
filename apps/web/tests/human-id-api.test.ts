/**
 * /api/pages/human-id (spec 05.34, KNW-480): the owner picks the format, new pages take the next
 * id, a typed id resolves through case and padding, a purged page's number is never reused, and a
 * bad prefix is refused.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'humanid-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  humanId: typeof import('@/server/handlers/pages/human-id/route')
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

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    humanId: await import('@/server/handlers/pages/human-id/route'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return workspace.id as string
}

it('issues ZK-0001, ZK-0002, then never reuses a purged page’s number', async () => {
  const ws = await workspace('Human ids')
  const put = await H.humanId.PUT(
    req(`pages/human-id?workspaceId=${ws}`, 'PUT', { format: { kind: 'prefix', prefix: 'zk' } }),
  )
  expect(put.status).toBe(200)
  const putBody = await put.json()
  expect(putBody.format).toEqual({ kind: 'prefix', prefix: 'zk' })
  expect(putBody.mixed).toBe(false)

  const one = await (
    await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'One', markdown: 'x' }))
  ).json()
  expect(one.page.properties.humanId).toBe('ZK-0001')
  const two = await (
    await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'Two', markdown: 'x' }))
  ).json()
  expect(two.page.properties.humanId).toBe('ZK-0002')

  // Trash the second page; the counter only moves forward (rule 6).
  const detail = await import('@/server/handlers/pages/[id]/route')
  await detail.DELETE(req(`pages/${two.page.id}?workspaceId=${ws}`, 'DELETE'), {
    params: Promise.resolve({ id: two.page.id }),
  })
  const three = await (
    await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'Three', markdown: 'x' }))
  ).json()
  expect(three.page.properties.humanId).toBe('ZK-0003')
})

it('resolves a typed id through case and padding, and answers null for an unknown id', async () => {
  const ws = await workspace('Human id resolve')
  await H.humanId.PUT(
    req(`pages/human-id?workspaceId=${ws}`, 'PUT', { format: { kind: 'prefix', prefix: 'ZK' } }),
  )
  await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'One', markdown: 'x' }))
  const body = await (
    await H.humanId.GET(req(`pages/human-id?workspaceId=${ws}&resolve=zk-1`))
  ).json()
  expect(body.resolved.humanId).toBe('ZK-0001')
  const missing = await (
    await H.humanId.GET(req(`pages/human-id?workspaceId=${ws}&resolve=ZK-9999`))
  ).json()
  expect(missing.resolved.humanId).toBeNull()
})

it('refuses a bad prefix and a workspace with no format issues no ids', async () => {
  const ws = await workspace('Human id rules')
  const bad = await H.humanId.PUT(
    req(`pages/human-id?workspaceId=${ws}`, 'PUT', { format: { kind: 'prefix', prefix: 'ZK-9' } }),
  )
  expect(bad.status).toBe(400)
  const page = await (
    await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'Plain', markdown: 'x' }))
  ).json()
  expect(page.page.properties.humanId).toBeUndefined()
  // The timestamp format needs no prefix and writes twelve digits.
  await H.humanId.PUT(
    req(`pages/human-id?workspaceId=${ws}`, 'PUT', { format: { kind: 'timestamp' } }),
  )
  const stamped = await (
    await H.pages.POST(req(`pages?workspaceId=${ws}`, 'POST', { title: 'Stamped', markdown: 'x' }))
  ).json()
  expect(stamped.page.properties.humanId).toMatch(/^\d{12}$/)
})
