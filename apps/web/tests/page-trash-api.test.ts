/**
 * The page trash through its route (spec 04 PGS-004): a deleted subtree is one entry, a link to a
 * trashed page resolves to a notice with the way back, and a restore empties the entry.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'trashapi-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  one: typeof import('@/server/handlers/pages/[id]/route')
  restore: typeof import('@/server/handlers/pages/[id]/restore/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  trash: typeof import('@/server/handlers/pages/trash/route')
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

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    one: await import('@/server/handlers/pages/[id]/route'),
    restore: await import('@/server/handlers/pages/[id]/restore/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    trash: await import('@/server/handlers/pages/trash/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, parentId: string | null = null) =>
    (
      await (
        await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'x', parentId }))
      ).json()
    ).page as { id: string }
  return { scope, make }
}
const del = (scope: string, id: string) =>
  H.one.DELETE(req(`pages/${id}?${scope}`, 'DELETE'), ctx(id))

it('lists nothing for a workspace with no deleted pages', async () => {
  const { scope, make } = await setup('Empty trash list')
  await make('Live')
  const body = await (await H.trash.GET(req(`pages/trash?${scope}`))).json()
  expect(body.entries).toEqual([])
})

it('lists a deleted subtree as one entry with 30 days left', async () => {
  const { scope, make } = await setup('Subtree entry')
  const a = await make('Course')
  const b = await make('Week 1', a.id)
  await make('Week 2', a.id)
  expect((await del(scope, a.id)).status).toBe(200)
  const { entries } = await (await H.trash.GET(req(`pages/trash?${scope}`))).json()
  expect(entries).toHaveLength(1)
  expect(entries[0]).toMatchObject({ rootId: a.id, title: 'Course', pageCount: 3, daysLeft: 30 })
  expect(entries[0].expired).toBe(false)
  expect(b.id).not.toBe(entries[0].rootId)
})

it('filters the list by title', async () => {
  const { scope, make } = await setup('Trash search')
  const a = await make('Budget plan')
  const b = await make('Reading list')
  await del(scope, a.id)
  await del(scope, b.id)
  const { entries } = await (await H.trash.GET(req(`pages/trash?${scope}&q=budget`))).json()
  expect(entries.map((e: { title: string }) => e.title)).toEqual(['Budget plan'])
})

it('resolves a link to a trashed child with a notice naming the head to restore', async () => {
  const { scope, make } = await setup('Trash notice')
  const a = await make('Course')
  const b = await make('Week 1', a.id)
  await del(scope, a.id)
  const res = await H.trash.GET(req(`pages/trash?${scope}&pageId=${b.id}`))
  expect(res.status).toBe(200)
  const { notice } = await res.json()
  expect(notice).toMatchObject({ pageId: b.id, restoreRootId: a.id, daysLeft: 30, expired: false })
})

it('answers 404 for the notice of a live page', async () => {
  const { scope, make } = await setup('Trash notice live')
  const a = await make('Live page')
  expect((await H.trash.GET(req(`pages/trash?${scope}&pageId=${a.id}`))).status).toBe(404)
})

it('empties the entry when the head is restored', async () => {
  const { scope, make } = await setup('Trash restore')
  const a = await make('Course')
  await make('Week 1', a.id)
  await del(scope, a.id)
  const r = await H.restore.POST(req(`pages/${a.id}/restore?${scope}`, 'POST'), ctx(a.id))
  expect(r.status).toBe(200)
  const { entries } = await (await H.trash.GET(req(`pages/trash?${scope}`))).json()
  expect(entries).toEqual([])
})

it('refuses an unknown query parameter', async () => {
  const { scope } = await setup('Trash strict')
  expect((await H.trash.GET(req(`pages/trash?${scope}&nope=1`))).status).toBe(400)
})
