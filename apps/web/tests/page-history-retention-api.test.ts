import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'historyretention-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  retention: typeof import('@/server/handlers/pages/[id]/history/retention/route')
}
const req = (path: string, method = 'GET') =>
  new Request(`http://localhost/api/${path}`, { method, headers: ownerHeaders() })
const ctx = (id: string): Ctx => ({ params: Promise.resolve({ id }) })
beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    retention: await import('@/server/handlers/pages/[id]/history/retention/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(
      new Request('http://localhost/api/workspaces', {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'create', name }),
      }),
    )
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(
      new Request(`http://localhost/api/pages?${scope}`, {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'P', markdown: 'One' }),
      }),
    )
  ).json()
  return { scope, id: page.id as string }
}

it('plans and applies a cleanup through the route, answering what went', async () => {
  const { scope, id } = await setup('History retention route')
  const plan = await (
    await H.retention.GET(req(`pages/${id}/history/retention?${scope}`), ctx(id))
  ).json()
  expect(plan.remove).toEqual([])
  const res = await H.retention.POST(req(`pages/${id}/history/retention?${scope}`, 'POST'), ctx(id))
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ removed: [], kept: 0 })
})

it('requires the owner session on the cleanup plan and apply', async () => {
  const { scope, id } = await setup('History retention auth')
  const anonPlan = await H.retention.GET(
    new Request(`http://localhost/api/pages/${id}/history/retention?${scope}`),
    ctx(id),
  )
  expect(anonPlan.status).toBe(401)
  const anonApply = await H.retention.POST(
    new Request(`http://localhost/api/pages/${id}/history/retention?${scope}`, { method: 'POST' }),
    ctx(id),
  )
  expect(anonApply.status).toBe(401)
})
