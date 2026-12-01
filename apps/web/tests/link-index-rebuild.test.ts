/**
 * The workspace rebuild (spec 05 KNW-240): the diagnostics action walks the workspace, writes rows
 * and a second pass over unchanged content reports zero changes.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkrebuild-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  diagnostics: typeof import('@/server/handlers/link-index/diagnostics/route')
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
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    diagnostics: await import('@/server/handlers/link-index/diagnostics/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Target', markdown: 'Body' }))
  await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Source', markdown: 'See [[Target]]' }))
  return { scope, workspaceId: workspace.id }
}

const rebuild = (scope: string) =>
  H.diagnostics.POST(
    req(`link-index/diagnostics?${scope}`, 'POST', { action: 'rebuild-workspace' }),
  )

it('builds rows for the workspace and reports what it did', async () => {
  const { scope } = await setup('Build')
  const res = await rebuild(scope)
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.progress.state).toBe('finished')
  expect(body.progress.pagesDone).toBe(2)
  expect(body.summary.rows).toBeGreaterThan(0)
  expect(body.changed).toBe(2)
  const diag = await (await H.diagnostics.GET(req(`link-index/diagnostics?${scope}`))).json()
  const rows = diag.values.find((v: { key: string }) => v.key === 'diagnostics.rows')
  expect(rows.value).toBeGreaterThan(0)
})

it('indexes a mention as a mention row', async () => {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Mentions' }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Target', markdown: 'Body' }))
  await H.pages.POST(
    req(`pages?${scope}`, 'POST', { title: 'Source', markdown: 'The Target is described here' }),
  )
  const body = await (await rebuild(scope)).json()
  const { getDb, linkIndexRows } = await import('@learning-hub/db')
  const rows = getDb().select().from(linkIndexRows).all()
  expect(body.summary.rows).toBeGreaterThan(0)
  expect(rows.some((row) => row.linkType === 'mention')).toBe(true)
})

it('reports zero changes on a second pass over unchanged content', async () => {
  const { scope } = await setup('Idempotent')
  await rebuild(scope)
  const second = await (await rebuild(scope)).json()
  expect(second.summary.changed).toBe(0)
  expect(second.summary.skipped).toBe(2)
  expect(second.summary.rows).toBe(0)
  expect(second.changed).toBe(0)
})

it('indexes a page again after its body changes', async () => {
  const { scope, workspaceId } = await setup('Changed')
  await rebuild(scope)
  const { pages } = await (await H.pages.GET(req(`pages?${scope}`))).json()
  const source = pages.find((p: { title: string }) => p.title === 'Source')
  await H.detail.PATCH(
    req(`pages/${source.id}?${scope}`, 'PATCH', { markdown: 'See [[Target]] twice: [[Target]]' }),
    { params: Promise.resolve({ id: source.id }) },
  )
  const third = await (await rebuild(`workspaceId=${workspaceId}`)).json()
  expect(third.summary.changed).toBe(1)
  expect(third.changed).toBe(1)
})

it('indexes a page edited in the block editor from the rows it writes', async () => {
  const { scope, workspaceId } = await setup('Edited body')
  const store = await import('@learning-hub/db')
  const blocks = await import('@/server/handlers/pages/[id]/blocks/route')
  // A page whose only link is written in the editor: its JSON copy stays empty, so an index built
  // from that copy has no link at all.
  const created = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Editor page' }))
  ).json()
  const patched = await blocks.PATCH(
    req(`pages/${created.page.id}/blocks?${scope}`, 'PATCH', {
      ops: [
        {
          kind: 'insert',
          type: 'paragraph',
          text: [{ t: '\ufffc', ref: { kind: 'page', title: 'Target' } }],
        },
      ],
    }),
    { params: Promise.resolve({ id: created.page.id }) },
  )
  expect(patched.status).toBe(200)

  const res = await rebuild(scope)
  expect(res.status).toBe(200)
  const rows = store.listPageLinkRows({ workspaceId, pageId: created.page.id }, {})
  expect(rows.map((row) => row.displayText ?? '')).toContain('Target')
})
