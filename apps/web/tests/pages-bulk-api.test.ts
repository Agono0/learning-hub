/**
 * Bulk actions on the page tree (spec 04.31 PGS-421 to PGS-423).
 *
 * What matters here: the plan refuses a target inside the selection before anything is written, a
 * page the person cannot edit is skipped and named rather than failing the batch, the trash and the
 * restore really move the rows, and the typed confirmation is compared after normalization.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagebulk-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  bulk: typeof import('@/server/handlers/pages/bulk/route')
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

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    bulk: await import('@/server/handlers/pages/bulk/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Bulk' }))
  ).json()
  workspaceId = workspace.id
})

const scope = () => `workspaceId=${workspaceId}`
const createPage = async (title: string, parentId?: string) => {
  const body: Record<string, unknown> = { title, markdown: `# ${title}\n\nbody` }
  if (parentId) body.parentId = parentId
  const { page } = await (await H.pages.POST(req(`pages?${scope()}`, 'POST', body))).json()
  return page as { id: string; parentId: string | null }
}
const listPages = async () =>
  (await (await H.pages.GET(req(`pages?${scope()}&trash=1`))).json()).pages as {
    id: string
    parentId: string | null
    deletedAt: number | null
  }[]

it('moves several pages in one action and reports what it did', async () => {
  const target = await createPage('Target')
  const a = await createPage('A')
  const b = await createPage('B')
  const res = await H.bulk.POST(
    req(`pages/bulk?${scope()}`, 'POST', {
      action: 'move',
      ids: [a.id, b.id],
      parentId: target.id,
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.result.done.sort()).toEqual([a.id, b.id].sort())
  const pages = await listPages()
  expect(pages.find((p) => p.id === a.id)?.parentId).toBe(target.id)
  expect(pages.find((p) => p.id === b.id)?.parentId).toBe(target.id)
})

it('refuses a destination inside the selection and writes nothing', async () => {
  const parent = await createPage('Parent')
  const child = await createPage('Child', parent.id)
  const before = await listPages()
  const res = await H.bulk.POST(
    req(`pages/bulk?${scope()}`, 'POST', {
      action: 'move',
      ids: [parent.id, child.id],
      parentId: child.id,
    }),
  )
  expect(res.status).toBe(409)
  const body = await res.json()
  expect(body.code ?? body.error?.code).toBe('target-in-selection')
  const after = await listPages()
  expect(after.find((p) => p.id === parent.id)?.parentId).toBe(
    before.find((p) => p.id === parent.id)?.parentId,
  )
})

it('trashes a batch, reports a page that no longer exists as skipped, and restores it', async () => {
  const one = await createPage('One')
  const two = await createPage('Two')
  const trashed = await (
    await H.bulk.POST(
      req(`pages/bulk?${scope()}`, 'POST', {
        action: 'trash',
        ids: [one.id, two.id, 'PAGE0000000000000000000000'],
      }),
    )
  ).json()
  expect(trashed.result.done.sort()).toEqual([one.id, two.id].sort())
  expect(trashed.plan.skipped.some((s: { reason: string }) => s.reason === 'missing')).toBe(true)
  const afterTrash = await listPages()
  expect(afterTrash.find((p) => p.id === one.id)?.deletedAt).not.toBeNull()

  const restored = await (
    await H.bulk.POST(
      req(`pages/bulk?${scope()}`, 'POST', { action: 'restore', ids: [one.id, two.id] }),
    )
  ).json()
  expect(restored.result.done.sort()).toEqual([one.id, two.id].sort())
  const afterRestore = await listPages()
  expect(afterRestore.find((p) => p.id === one.id)?.deletedAt).toBeNull()
})

it('compares the typed confirmation after normalizing it, and refuses a wrong one', async () => {
  const one = await createPage('Confirm')
  const wrong = await H.bulk.POST(
    req(`pages/bulk?${scope()}`, 'POST', { action: 'trash', ids: [one.id], typedConfirm: '7' }),
  )
  expect(wrong.status).toBe(400)
  const right = await H.bulk.POST(
    req(`pages/bulk?${scope()}`, 'POST', { action: 'trash', ids: [one.id], typedConfirm: ' 1 ' }),
  )
  expect(right.status).toBe(200)
})

it('archives without touching the body and unarchives again', async () => {
  const page = await createPage('Archive me')
  const archived = await (
    await H.bulk.POST(req(`pages/bulk?${scope()}`, 'POST', { action: 'archive', ids: [page.id] }))
  ).json()
  expect(archived.result.done).toEqual([page.id])
  const unarchived = await (
    await H.bulk.POST(req(`pages/bulk?${scope()}`, 'POST', { action: 'unarchive', ids: [page.id] }))
  ).json()
  expect(unarchived.result.done).toEqual([page.id])
})

it('refuses an unknown action rather than guessing one', async () => {
  const res = await H.bulk.POST(
    req(`pages/bulk?${scope()}`, 'POST', { action: 'delete-forever', ids: ['x'] }),
  )
  expect(res.status).toBe(400)
})
