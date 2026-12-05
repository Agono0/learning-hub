import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagesanchors-')), 'db.sqlite')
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

it('lists headings and blocks of a page for the link menu, scoped', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const anchors = await import('@/server/handlers/pages/[id]/anchors/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Anchors API' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const markdown = '# Intro\n\nFirst paragraph.\n\n## Intro\n\nSecond paragraph.\n\n## Plan\n'
  const page = (
    await (await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Doc', markdown }))).json()
  ).page

  const res = await anchors.GET(req(`pages/${page.id}/anchors?${scope}`), ctx(page.id))
  expect(res.status).toBe(200)
  const body = await res.json()
  // The first heading of each text wins, so the repeated "Intro" is listed once.
  expect(body.headings.map((h: { text: string }) => h.text)).toEqual(['Intro', 'Plan'])
  expect(body.headings.map((h: { level: number }) => h.level)).toEqual([1, 2])
  const previews = body.blocks.map((b: { preview: string }) => b.preview)
  expect(previews).toContain('First paragraph.')
  expect(previews).toContain('Second paragraph.')
  for (const b of body.blocks as { id: string }[]) {
    expect(b.id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/)
  }

  expect((await anchors.GET(req(`pages/${page.id}/anchors`), ctx(page.id))).status).toBe(400)
  expect(
    (
      await anchors.GET(
        req(`pages/${page.id}/anchors?workspaceId=00000000000000000000000009`),
        ctx(page.id),
      )
    ).status,
  ).toBe(403)
  expect((await anchors.GET(req(`pages/missing/anchors?${scope}`), ctx('missing'))).status).toBe(
    404,
  )
})
