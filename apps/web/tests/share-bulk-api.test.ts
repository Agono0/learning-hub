/**
 * Bulk page share route (section 6 slice U): one request sets the link row of several pages, skips
 * and names the ones it may not touch, asks to confirm "anyone" for more than one page, and writes
 * nothing when it refuses.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'sharebulk-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  bulk: typeof import('@/server/handlers/share/bulk/route')
  link: typeof import('@/server/handlers/pages/[id]/link-access/route')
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

let workspaceId = ''
const scope = () => `workspaceId=${workspaceId}`

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    bulk: await import('@/server/handlers/share/bulk/route'),
    link: await import('@/server/handlers/pages/[id]/link-access/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Share' }))
  ).json()
  workspaceId = workspace.id
})

const createPage = async (title: string) => {
  const { page } = await (
    await H.pages.POST(req(`pages?${scope()}`, 'POST', { title, markdown: `# ${title}\n\nbody` }))
  ).json()
  return page as { id: string }
}
const linkOf = async (id: string) =>
  (
    await (
      await H.link.GET(req(`pages/${id}/link-access?${scope()}`), {
        params: Promise.resolve({ id }),
      })
    ).json()
  ).link as { state: string; level: string; address: string | null }

const post = (body: unknown) => H.bulk.POST(req(`share/bulk?${scope()}`, 'POST', body))

it('shares several pages to the workspace in one request and gives each an address', async () => {
  const a = await createPage('A')
  const b = await createPage('B')
  const res = await post({ ids: [a.id, b.id], state: 'workspace', level: 'comment' })
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.changed.map((c: { pageId: string }) => c.pageId).sort()).toEqual([a.id, b.id].sort())
  expect(body.skipped).toEqual([])
  for (const id of [a.id, b.id]) {
    const link = await linkOf(id)
    expect(link.state).toBe('workspace')
    expect(link.level).toBe('comment')
    expect(link.address).toBeTruthy()
  }
})

it('names a missing page and an unchanged page as skipped, and keeps the address of the unchanged one', async () => {
  const a = await createPage('Same')
  await post({ ids: [a.id], state: 'workspace', level: 'view' })
  const before = await linkOf(a.id)
  const res = await post({ ids: [a.id, 'nope'], state: 'workspace', level: 'view' })
  const body = await res.json()
  expect(body.changed).toEqual([])
  expect(body.skipped).toEqual([
    { id: a.id, reason: 'unchanged' },
    { id: 'nope', reason: 'missing' },
  ])
  expect((await linkOf(a.id)).address).toBe(before.address)
})

it('refuses anyone for several pages until confirmed, and writes nothing meanwhile', async () => {
  const a = await createPage('X')
  const b = await createPage('Y')
  const refused = await post({ ids: [a.id, b.id], state: 'anyone', level: 'view' })
  expect(refused.status).toBe(409)
  expect(JSON.stringify(await refused.json())).toContain('confirm')
  expect((await linkOf(a.id)).state).toBe('off')
  const ok = await post({ ids: [a.id, b.id], state: 'anyone', level: 'view', confirmAnyone: true })
  expect(ok.status).toBe(200)
  expect((await linkOf(b.id)).state).toBe('anyone')
})

it('turns links off in bulk', async () => {
  const a = await createPage('Off')
  await post({ ids: [a.id], state: 'workspace', level: 'view' })
  const res = await post({ ids: [a.id], state: 'off', level: 'view' })
  expect(res.status).toBe(200)
  expect((await linkOf(a.id)).state).toBe('off')
})

it('rejects an empty selection and a body with unknown fields', async () => {
  expect((await post({ ids: [], state: 'workspace' })).status).toBe(400)
  expect((await post({ ids: ['a'], state: 'workspace', extra: 1 })).status).toBe(400)
})
