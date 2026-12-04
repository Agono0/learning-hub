/**
 * The published-pages limit, enforced at the route that spends it (ENT-003; spec 15.2, USE-001 rule 8).
 *
 * The point of this file is the refusal, not the checker: five pages fit on the free plan, the sixth
 * publish answers 403 with `plan.limit.exceeded` and stores nothing, and a page that is already live
 * keeps publishing at the cap because re-publishing does not consume quota. The meter row is written
 * only after the rows exist, so the usage screen and the rows agree.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'planpublish-')), 'db.sqlite')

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

it('refuses the sixth publish on the free plan and stores nothing', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const readings = await import('@/server/usage-readings')
  const db = await import('@learning-hub/db')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Limits' }))
  ).json()
  const workspaceId = w.workspace.id as string
  const scope = `workspaceId=${workspaceId}`

  const openPage = async (title: string) => {
    const doc = (
      await (
        await pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: `# ${title}\n` }))
      ).json()
    ).page
    await linkAccess.POST(
      req(`pages/${doc.id}/link-access?${scope}`, 'POST', { state: 'anyone' }),
      ctx(doc.id),
    )
    return doc.id as string
  }

  // The free plan allows five published pages; five publishes fit exactly.
  const live: string[] = []
  for (let i = 1; i <= 5; i += 1) {
    const id = await openPage(`Page ${i}`)
    const res = await publish.POST(req(`pages/${id}/publish?${scope}`, 'POST', {}), ctx(id))
    expect(res.status, `publish ${i} should fit`).toBe(200)
    expect((await res.json()).publish.status).toBe('live')
    live.push(id)
  }

  // The sixth is refused before it writes, with a code a client can act on and the numbers behind it.
  const sixth = await openPage('Page 6')
  const refused = await publish.POST(req(`pages/${sixth}/publish?${scope}`, 'POST', {}), ctx(sixth))
  expect(refused.status).toBe(403)
  const body = (await refused.json()) as {
    error: string
    code: string
    detail: { limitKey: string; usage: number; limit: number; action: string }
  }
  expect(body.code).toBe('plan.limit.exceeded')
  expect(body.detail.limitKey).toBe('published_pages')
  expect(body.detail.usage).toBe(5)
  expect(body.detail.limit).toBe(5)
  expect(body.detail.action).toContain('upgrade')
  // A refusal changes nothing: no row, and the meter still counts the five that exist.
  expect(db.getPublishedPage(sixth)).toBeNull()

  // Re-publishing a page that is already live does not consume quota, so it still works at the cap.
  const again = await publish.POST(
    req(`pages/${live[0]}/publish?${scope}`, 'POST', {}),
    ctx(live[0]),
  )
  expect(again.status).toBe(200)

  // The meter is written after the writes, and it matches the live rows the usage screen reads.
  const now = new Date().toISOString()
  const cycle = readings.currentCycleByLimit('UTC', now).published_pages
  const meter = db.readMeter({ workspaceId, limitKey: 'published_pages', windowStart: cycle })
  expect(meter?.value).toBe(5)
  // `currentUsageByLimit` resolves the local workspace, which is the one the app runs as; this test
  // publishes into a named workspace, so the row is read by id above rather than through it.
})
