/**
 * The pages list names the live published pages, in the one read the tree already makes (#5366,
 * spec 04 PGS-290 rule 8: "a published page shows a published badge in the sidebar").
 *
 * The alternative was a field on the page record, which would be a second copy of a fact the publish
 * route owns and could drift from it, or a read per row, which is a request per page in a tree of
 * any size. This holds the shape that was chosen: the list answers `publishedPageIds`, it answers it
 * on the `trash=1` call the page screen actually makes, it names only live pages, and a takedown
 * stops naming the page in the same read.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pageslisted-')), 'db.sqlite')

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

it('names the live published page in the list, and stops naming it after a takedown', async () => {
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const workspaces = await import('@/server/handlers/workspaces/route')

  const w = await (
    await workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Fixture workspace' }))
  ).json()
  const scope = `workspaceId=${w.workspace.id}`
  const handbook = (
    await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Handbook', markdown: '# Handbook\n' }))
    ).json()
  ).page
  const draft = (
    await (
      await pages.POST(req(`pages?${scope}`, 'POST', { title: 'Second note', markdown: '# Second note\n' }))
    ).json()
  ).page

  // Nothing is published yet, and the list says so rather than staying silent about the question.
  const before = await (await pages.GET(req(`pages?${scope}`))).json()
  expect(before.publishedPageIds).toEqual([])
  expect(before.pages.map((p: { id: string }) => p.id).sort()).toEqual(
    [handbook.id, draft.id].sort(),
  )

  await linkAccess.POST(
    req(`pages/${handbook.id}/link-access?${scope}`, 'POST', { state: 'anyone' }),
    ctx(handbook.id),
  )
  const published = await publish.POST(
    req(`pages/${handbook.id}/publish?${scope}`, 'POST', {}),
    ctx(handbook.id),
  )
  expect(published.status).toBe(200)

  const afterPublish = await (await pages.GET(req(`pages?${scope}`))).json()
  expect(afterPublish.publishedPageIds).toEqual([handbook.id])

  // The page screen reads `trash=1` and filters on the client, so that is the call that has to carry
  // the same fact; otherwise the sidebar it draws is the one place the marker never arrives.
  const treeCall = await (await pages.GET(req(`pages?${scope}&trash=1`))).json()
  expect(treeCall.publishedPageIds).toEqual([handbook.id])

  const takenDown = await publish.DELETE(
    req(`pages/${handbook.id}/publish?${scope}`, 'DELETE', {}),
    ctx(handbook.id),
  )
  expect(takenDown.status).toBe(200)
  expect((await (await pages.GET(req(`pages?${scope}`))).json()).publishedPageIds).toEqual([])
})
