/**
 * /api/pages/[id]/heading-anchors (spec 05 KNW-680): the anchor id comes from the block id, so a
 * rename changes the slug and never the id; the link text is the heading text; resolving an
 * unknown anchor answers 404, not a guess.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'hanchors-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  anchors: typeof import('@/server/handlers/pages/[id]/heading-anchors/route')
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

let workspaceId = ''
let pageId = ''

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    anchors: await import('@/server/handlers/pages/[id]/heading-anchors/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Anchors' }))
  ).json()
  workspaceId = workspace.id
  const res = await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', {
      title: 'Anchored',
      markdown: '# The Plan\n\nSome body text here.\n\n## Second Part\n\nMore text.\n',
    }),
  )
  pageId = (await res.json()).page.id
})

it('lists an anchor per heading with a stable id, a slug and a href', async () => {
  const body = await (
    await H.anchors.GET(
      req(`pages/${pageId}/heading-anchors?workspaceId=${workspaceId}`),
      ctx(pageId),
    )
  ).json()
  expect(body.limit).toBe(200)
  expect(body.refused).toEqual([])
  const plan = body.anchors.find((a: { text: string }) => a.text === 'The Plan')
  expect(plan.anchorId).toMatch(/^h-[0-9a-f]{6}$/)
  expect(plan.slug).toBe('the-plan')
  expect(plan.href).toBe(`#the-plan-${plan.anchorId}`)
})

it('keeps the anchor id across a rename while the slug follows the text', async () => {
  const before = await (
    await H.anchors.GET(
      req(`pages/${pageId}/heading-anchors?workspaceId=${workspaceId}`),
      ctx(pageId),
    )
  ).json()
  const first = before.anchors.find((a: { text: string }) => a.text === 'The Plan')
  // A rename in the editor edits the heading block's text and keeps the block id; the anchor id
  // comes from the block id, so it must survive (KNW-680 rule 2).
  const blocks = await import('@/server/handlers/pages/[id]/blocks/route')
  await blocks.PATCH(
    req(`pages/${pageId}/blocks?workspaceId=${workspaceId}`, 'PATCH', {
      ops: [{ kind: 'update', id: first.blockId, text: [{ t: 'The Renamed Plan' }] }],
    }),
    ctx(pageId),
  )
  const after = await (
    await H.anchors.GET(
      req(`pages/${pageId}/heading-anchors?workspaceId=${workspaceId}`),
      ctx(pageId),
    )
  ).json()
  const renamed = after.anchors.find((a: { anchorId: string }) => a.anchorId === first.anchorId)
  expect(renamed).toBeDefined()
  expect(renamed.text).toBe('The Renamed Plan')
  expect(renamed.slug).toBe('the-renamed-plan')
  // A link written before the rename still resolves to the same block.
  const resolved = await (
    await H.anchors.POST(
      req(`pages/${pageId}/heading-anchors?workspaceId=${workspaceId}`, 'POST', {
        action: 'resolve',
        anchorId: first.anchorId,
      }),
      ctx(pageId),
    )
  ).json()
  expect(resolved.anchor.blockId).toBe(first.blockId)
})

it('answers 404 for an anchor the note does not hold', async () => {
  const res = await H.anchors.POST(
    req(`pages/${pageId}/heading-anchors?workspaceId=${workspaceId}`, 'POST', {
      action: 'resolve',
      anchorId: 'h-000000',
    }),
    ctx(pageId),
  )
  expect(res.status).toBe(404)
})

it('hands back no href for a heading past the anchor cap', async () => {
  // 201 headings on one note: the 201st is refused an anchor id, so there is no link for it.
  const markdown = Array.from({ length: 201 }, (_, i) => `## Section ${i + 1}`).join('\n\n')
  const created = await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Over the cap', markdown }),
  )
  const overId = (await created.json()).page.id
  const listed = await (
    await H.anchors.GET(req(`pages/${overId}/heading-anchors?workspaceId=${workspaceId}`), ctx(overId))
  ).json()
  expect(listed.limit).toBe(200)
  expect(listed.refused).toHaveLength(1)

  const refused = await H.anchors.POST(
    req(`pages/${overId}/heading-anchors?workspaceId=${workspaceId}`, 'POST', {
      action: 'href',
      blockId: listed.refused[0],
    }),
    ctx(overId),
  )
  expect(refused.status).toBe(404)
  expect((await refused.json()).href).toBeNull()

  const first = await H.anchors.POST(
    req(`pages/${overId}/heading-anchors?workspaceId=${workspaceId}`, 'POST', {
      action: 'href',
      blockId: listed.anchors[0].blockId,
    }),
    ctx(overId),
  )
  expect(first.status).toBe(200)
  expect((await first.json()).href).toBe(listed.anchors[0].href)
})
