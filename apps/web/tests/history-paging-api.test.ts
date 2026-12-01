/**
 * History paging (spec 04 PGS-330 rule 4): the list answers a page and says whether more exist, and
 * the next page starts before the oldest version already shown.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'histpaging-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  history: typeof import('@/server/handlers/pages/[id]/history/route')
  restore: typeof import('@/server/handlers/pages/[id]/history/[version]/restore/route')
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
    history: await import('@/server/handlers/pages/[id]/history/route'),
    restore: await import('@/server/handlers/pages/[id]/history/[version]/restore/route'),
  }
})

it('answers a page of versions and says when there are more', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Paging' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Long', markdown: 'One' }))
  ).json()
  for (const text of ['Two', 'Three', 'Four'])
    await H.detail.PATCH(
      req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: text }),
      ctx(page.id),
    )

  const first = await (
    await H.history.GET(req(`pages/${page.id}/history?${scope}&limit=1`), ctx(page.id))
  ).json()
  expect(first.versions).toHaveLength(1)
  expect(first.hasMore).toBe(true)
  const oldest = first.versions[0].version
  const next = await (
    await H.history.GET(
      req(`pages/${page.id}/history?${scope}&limit=1&before=${oldest}`),
      ctx(page.id),
    )
  ).json()
  expect(next.versions.every((v: { version: number }) => v.version < oldest)).toBe(true)
})

it('refuses an unknown query parameter instead of ignoring it', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Strict' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Strict', markdown: 'One' }))
  ).json()
  const res = await H.history.GET(req(`pages/${page.id}/history?${scope}&cursor=5`), ctx(page.id))
  expect(res.status).toBe(400)
})
