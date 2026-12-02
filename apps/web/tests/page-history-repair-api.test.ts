import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historyrepair-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string; version: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  list: typeof import('@/server/handlers/pages/[id]/history/route')
  one: typeof import('@/server/handlers/pages/[id]/history/[version]/route')
  repair: typeof import('@/server/handlers/pages/[id]/history/repair/route')
  registry: typeof import('@/hub/handlers-registry')
  db: typeof import('@learning-hub/db')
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
    list: await import('@/server/handlers/pages/[id]/history/route'),
    one: await import('@/server/handlers/pages/[id]/history/[version]/route'),
    repair: await import('@/server/handlers/pages/[id]/history/repair/route'),
    registry: await import('@/hub/handlers-registry'),
    db: await import('@learning-hub/db'),
  }
})

async function setup(name: string, saves: string[]) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: saves[0] }))
  ).json()
  // Rapid saves collapse into one delta version, so this yields v1 (full) plus one delta.
  for (const markdown of saves.slice(1))
    await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { markdown }), ctx(page.id))
  return { scope, id: page.id as string }
}

async function damage(pageId: string, version: number) {
  const db = H.db.getDb()
  const { eq } = await import('drizzle-orm')
  const row = db
    .select()
    .from(H.db.pageSnapshots)
    .where(eq(H.db.pageSnapshots.pageId, pageId))
    .all()
    .find((r) => r.version === version)!
  db.update(H.db.pageSnapshots)
    .set({ blocksJson: '[{"id":"x"}]' })
    .where(eq(H.db.pageSnapshots.id, row.id))
    .run()
}

it('repairs a damaged chain through the route and drops only the unreadable versions', async () => {
  const { scope, id } = await setup('History repair', ['One', 'Two'])
  await damage(id, 2)
  const fallen = await (await H.one.GET(req(`pages/${id}/history/2?${scope}`), ctx(id, '2'))).json()
  expect(fallen.notice).toContain('damaged')
  expect(fallen.markdown).toContain('One')

  const res = await H.repair.POST(req(`pages/${id}/history/repair?${scope}`, 'POST'), ctx(id))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.repaired).toBe(true)
  expect(body.baseVersion).toBe(1)
  expect(body.removedVersions).toEqual([2])

  const list = await (await H.list.GET(req(`pages/${id}/history?${scope}`), ctx(id))).json()
  expect(list.versions.map((v: { version: number }) => v.version)).toEqual([1])
  const healed = await (await H.one.GET(req(`pages/${id}/history/1?${scope}`), ctx(id))).json()
  expect(healed.notice).toBeUndefined()
  expect(healed.markdown).toContain('One')
})

it('answers 409 when the chain is damaged from its first version, 200 when healthy', async () => {
  const broken = await setup('History repair refusal', ['One', 'Two'])
  await damage(broken.id, 1)
  const refused = await H.repair.POST(
    req(`pages/${broken.id}/history/repair?${broken.scope}`, 'POST'),
    ctx(broken.id),
  )
  expect(refused.status).toBe(409)

  const healthy = await setup('History repair noop', ['One', 'Two'])
  const ok = await H.repair.POST(
    req(`pages/${healthy.id}/history/repair?${healthy.scope}`, 'POST'),
    ctx(healthy.id),
  )
  expect(ok.status).toBe(200)
  expect(await ok.json()).toEqual({ repaired: false, baseVersion: null, removedVersions: [] })
})

it('requires the owner session and the workspace scope', async () => {
  const { scope, id } = await setup('History repair auth', ['One', 'Two'])
  const anon = await H.repair.POST(
    new Request(`http://localhost/api/pages/${id}/history/repair?${scope}`, { method: 'POST' }),
    ctx(id),
  )
  expect(anon.status).toBe(401)
  const missingScope = await H.repair.POST(req(`pages/${id}/history/repair`, 'POST'), ctx(id))
  expect(missingScope.status).toBe(400)
})
