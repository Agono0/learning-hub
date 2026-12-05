/**
 * The last full access row on a page (spec 04 PGS-320, PGS-322): it can be removed by nobody and
 * cannot be lowered either, so a page always keeps one person who can manage it.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'grants-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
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
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
  }
})

async function page() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Grants' }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  return { scope: `workspaceId=${workspace.id}`, id: created.page.id as string }
}

const grant = (id: string, scope: string, principalId: string, level: string) =>
  H.grants.POST(req(`pages/${id}/grants?${scope}`, 'POST', { principalId, level }), ctx(id))

it('refuses to lower the only full access row', async () => {
  const { scope, id } = await page()
  await grant(id, scope, 'ann', 'full')
  expect((await grant(id, scope, 'ann', 'view')).status).toBe(403)
})

it('allows lowering a full row while another full row remains', async () => {
  const { scope, id } = await page()
  await grant(id, scope, 'ann', 'full')
  await grant(id, scope, 'bob', 'full')
  const res = await grant(id, scope, 'ann', 'view')
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.people.find((p: { principalId: string }) => p.principalId === 'ann').level).toBe(
    'view',
  )
})
