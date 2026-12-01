/**
 * Page identity (spec 04 PGS-140 to PGS-146): the page route stores an icon and a cover record and
 * refuses a cover it cannot paint.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'identity-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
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
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Look', markdown: 'Body' }))
  ).json()
  return { scope, page }
}

it('stores an icon and a gradient cover and hands them back', async () => {
  const { scope, page } = await setup('Icon')
  const res = await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', {
      icon: '📚',
      cover: { kind: 'gradient', value: 'dawn' },
    }),
    ctx(page.id),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.page.icon).toBe('📚')
  expect(body.page.cover).toEqual({ kind: 'gradient', value: 'dawn' })
  const read = await (await H.detail.GET(req(`pages/${page.id}?${scope}`), ctx(page.id))).json()
  expect(read.page.cover.value).toBe('dawn')
})

it('clears the icon and the cover with null', async () => {
  const { scope, page } = await setup('Clear')
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', {
      icon: '🎯',
      cover: { kind: 'color', value: '#123456' },
    }),
    ctx(page.id),
  )
  const res = await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { icon: null, cover: null }),
    ctx(page.id),
  )
  const body = await res.json()
  expect(body.page.icon).toBeNull()
  expect(body.page.cover).toBeNull()
})

it('refuses a cover record it cannot paint', async () => {
  const { scope, page } = await setup('Bad')
  const res = await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { cover: { kind: 'gradient', value: 'sunset' } }),
    ctx(page.id),
  )
  expect(res.status).toBeGreaterThanOrEqual(400)
})
