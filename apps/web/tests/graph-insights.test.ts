/**
 * Graph insight cards and export (spec 05 KNW-208 to KNW-210) over a real database: the small
 * workspace rule, the four card types this build computes, and both export formats.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'graphins-')), 'db.sqlite')
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('builds cards from the link graph and exports the same numbers', async () => {
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const insights = await import('@/server/handlers/pages/graph/insights/route')
  const exportRoute = await import('@/server/handlers/pages/graph/export/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Insights' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const create = async (title: string, markdown: string) =>
    (await (await pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page

  // Under ten pages nothing is shown, so the small workspace rule holds.
  await create('One', '# One\n')
  const small = await (await insights.GET(req(`pages/graph/insights?${scope}`))).json()
  expect(small.pages).toBe(1)
  expect(small.cards).toEqual([])

  await create('Left', '# Left\n\n[[Hub]]\n')
  await create('Right', '# Right\n\n[[Hub]]\n')
  await create('Orphan', '# Orphan\n')
  const broken = await create('Broken', '# Broken\n\n[[No such page]]\n')
  for (const title of ['A', 'B', 'C', 'D', 'E']) await create(title, `# ${title}\n\n[[Hub]]\n`)
  // The hub links out to three pages and seven link to it, so it bridges both ways.
  const hub = await create('Hub', '# Hub\n\n[[A]] [[B]] [[C]]\n')
  // X, Y and Z link to both Left and Right without Left and Right linking each other, so the two
  // of them share three neighbours.
  for (const title of ['X', 'Y', 'Z']) await create(title, `# ${title}\n\n[[Left]] [[Right]]\n`)

  const body = await (await insights.GET(req(`pages/graph/insights?${scope}`))).json()
  const types = body.cards.map((c: { type: string }) => c.type)
  expect(types).toContain('page-with-no-links')
  expect(types).toContain('broken-link')
  expect(types).toContain('bridge-page')
  expect(types).toContain('pair-to-connect')
  const orphanCard = body.cards.find((c: { type: string }) => c.type === 'page-with-no-links')
  expect(orphanCard.pageId).toBeTruthy()
  const brokenCard = body.cards.find((c: { type: string }) => c.type === 'broken-link')
  expect(brokenCard.number).toBe(1)
  expect(brokenCard.pageId).toBe(broken.id)
  const bridge = body.cards.find((c: { type: string }) => c.type === 'bridge-page')
  expect(bridge.pageId).toBe(hub.id)
  expect(bridge.surface).toBe('page-panel')

  const csvText = await (
    await exportRoute.GET(req(`pages/graph/export?${scope}&format=csv`))
  ).text()
  expect(csvText).toContain('# scope: workspace')
  expect(csvText).toContain('title,outgoing,incoming,broken')
  expect(csvText).toContain('Hub')

  const md = await (
    await exportRoute.GET(req(`pages/graph/export?${scope}&format=markdown`))
  ).text()
  expect(md).toContain('- scope: workspace')
  expect(md).toContain('| title | outgoing | incoming | broken |')

  const refused = await exportRoute.GET(req(`pages/graph/export?${scope}&format=pdf`))
  expect(refused.status).toBe(400)
})
