import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'dailyapi-')), 'db.sqlite')
let H: {
  daily: typeof import('@/server/handlers/pages/daily/route')
  template: typeof import('@/server/handlers/pages/daily/template/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  pages: typeof import('@/server/handlers/pages/route')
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
beforeAll(async () => {
  H = {
    daily: await import('@/server/handlers/pages/daily/route'),
    template: await import('@/server/handlers/pages/daily/template/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})
it('opens, templates, lists by month and restores a trashed day, scoped to the workspace', async () => {
  const w = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Daily API' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  expect((await H.daily.POST(req('pages/daily', 'POST', { date: '2026-11-29' }))).status).toBe(400)
  expect(
    (await H.daily.POST(req(`pages/daily?${scope}`, 'POST', { date: '2026-02-30' }))).status,
  ).toBe(400)
  expect(
    (await H.daily.POST(req(`pages/daily?${scope}`, 'POST', { date: '2026-11-29', extra: 1 })))
      .status,
  ).toBe(400)
  expect(
    (await (await H.template.GET(req(`pages/daily/template?${scope}`))).json()).template,
  ).toBeNull()
  const put = await H.template.PUT(
    req(`pages/daily/template?${scope}`, 'PUT', { markdown: '## {{weekday}} {{date}} {{time}}' }),
  )
  expect(put.status).toBe(200)
  const first = await H.daily.POST(
    req(`pages/daily?${scope}`, 'POST', { date: '2026-11-29', localTime: '07:05' }),
  )
  expect(first.status).toBe(201)
  const { page } = await first.json()
  const ctx = { params: Promise.resolve({ id: page.id }) }
  const detail = await (await H.detail.GET(req(`pages/${page.id}?${scope}`), ctx)).json()
  expect(detail.markdown).toContain('Sunday 2026-11-29 07:05')
  expect(
    (await H.daily.POST(req(`pages/daily?${scope}`, 'POST', { date: '2026-11-29' }))).status,
  ).toBe(200)
  await H.daily.POST(req(`pages/daily?${scope}`, 'POST', { date: '2026-12-01' }))
  const nov = await (await H.daily.GET(req(`pages/daily?${scope}&month=2026-11`))).json()
  expect(nov.pages.map((p: { title: string }) => p.title)).toEqual(['2026-11-29'])
  expect((await H.daily.GET(req(`pages/daily?${scope}&month=bad`))).status).toBe(400)
  await H.detail.DELETE(req(`pages/${page.id}?${scope}`, 'DELETE'), ctx)
  const back = await (
    await H.daily.POST(req(`pages/daily?${scope}`, 'POST', { date: '2026-11-29' }))
  ).json()
  expect(back).toMatchObject({ created: false, restored: true })
  expect(back.page.id).toBe(page.id)
  const other = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Other' }))
  ).json()
  const elsewhere = await (
    await H.daily.POST(
      req(`pages/daily?workspaceId=${other.workspace.id}`, 'POST', { date: '2026-11-29' }),
    )
  ).json()
  expect(elsewhere.page.id).not.toBe(page.id)
})
