/**
 * GET /api/home (spec 04 PGS-550): the sections a person lands on, in the core order, with the
 * empty ones already dropped and Continue showing the three most recent pages.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'homeapi-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  home: typeof import('@/server/handlers/home/route')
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
    home: await import('@/server/handlers/home/route'),
  }
})

async function setup(name: string, titles: string[]) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  for (const title of titles)
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'One' }))
  return { scope }
}

it('shows an empty home with the start line when the workspace has no pages', async () => {
  const { scope } = await setup('Home empty', [])
  const body = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(body.empty).toBe(true)
  expect(body.sections.map((s: { kind: string }) => s.kind)).toEqual(['today'])
})

it('puts Continue first with at most three pages, then Recent', async () => {
  const { scope } = await setup('Home sections', ['A', 'B', 'C', 'D', 'E'])
  const body = await (await H.home.GET(req(`home?${scope}`))).json()
  const kinds = body.sections.map((s: { kind: string }) => s.kind)
  expect(kinds[0]).toBe('continue')
  expect(kinds).toContain('recent')
  const cont = body.sections.find((s: { kind: string }) => s.kind === 'continue')
  expect(cont.pages.length).toBe(3)
  expect(body.empty).toBe(false)
})

it('names today even when there is no daily page yet', async () => {
  const { scope } = await setup('Home today', ['A'])
  const body = await (await H.home.GET(req(`home?${scope}`))).json()
  const today = body.sections.find((s: { kind: string }) => s.kind === 'today')
  expect(today.pages).toEqual([])
  expect(today.note).toBe(body.todayKey)
})

it('keeps the section count at seven or fewer', async () => {
  const { scope } = await setup('Home cap', ['A', 'B', 'C', 'D', 'E'])
  const body = await (await H.home.GET(req(`home?${scope}`))).json()
  expect(body.sections.length).toBeLessThanOrEqual(7)
})
