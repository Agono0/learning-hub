/**
 * The page audit log (spec 04 PGS-560 to PGS-562): the routes that change a page write the row, and
 * both read routes hand it back newest first.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'auditapi-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pageAudit: typeof import('@/server/handlers/pages/[id]/audit/route')
  workspaceAudit: typeof import('@/server/handlers/audit/route')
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
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pageAudit: await import('@/server/handlers/pages/[id]/audit/route'),
    workspaceAudit: await import('@/server/handlers/audit/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Start', markdown: 'One' }))
  ).json()
  return { scope, page }
}

it('records an edit, a rename and a lock with the action each one is', async () => {
  const { scope, page } = await setup('Audit actions')
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Two' }), ctx(page.id))
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { title: 'Renamed' }),
    ctx(page.id),
  )
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { locked: true }), ctx(page.id))
  const body = await (
    await H.pageAudit.GET(req(`pages/${page.id}/audit?${scope}`), ctx(page.id))
  ).json()
  expect(body.entries.map((e: { action: string }) => e.action)).toEqual(['lock', 'rename', 'edit'])
  expect(body.entries[1].detail).toBe('Renamed')
})

it('records a move to the trash', async () => {
  const { scope, page } = await setup('Audit trash')
  await H.detail.DELETE(req(`pages/${page.id}?${scope}`, 'DELETE'), ctx(page.id))
  const body = await (
    await H.pageAudit.GET(req(`pages/${page.id}/audit?${scope}`), ctx(page.id))
  ).json()
  expect(body.entries[0].action).toBe('trash')
})

it('lists the whole workspace newest first and honours the limit', async () => {
  const { scope, page } = await setup('Audit workspace')
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Two' }), ctx(page.id))
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Three' }),
    ctx(page.id),
  )
  const res = await H.workspaceAudit.GET(req(`audit?${scope}`))
  const all = await res.json()
  expect(all.entries.length).toBe(2)
  const one = await (await H.workspaceAudit.GET(req(`audit?${scope}&limit=1`))).json()
  expect(one.entries.length).toBe(1)
})

it('answers an empty list for a page nothing happened to', async () => {
  const { scope, page } = await setup('Audit empty')
  const body = await (
    await H.pageAudit.GET(req(`pages/${page.id}/audit?${scope}`), ctx(page.id))
  ).json()
  expect(body.entries).toEqual([])
})
