/**
 * Link hover preview route (spec 05 KNW-570). Runs with the owner session and answers 401 without
 * one; a locked page answers with the locked state and no title or text, and a page that is
 * missing or in the trash answers with the missing state.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkpreview-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  preview: typeof import('@/server/handlers/pages/[id]/preview/route')
}
const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    preview: await import('@/server/handlers/pages/[id]/preview/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'One') =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))).json()).page
  return { scope, make }
}

it('401s without an owner session', async () => {
  const { scope, make } = await setup('Preview auth')
  const page = await make('Hidden')
  const res = await H.preview.GET(
    req(`pages/${page.id}/preview?${scope}`, 'GET', undefined, {}),
    ctx(page.id),
  )
  expect(res.status).toBe(401)
})

it('400s without a valid workspace', async () => {
  const { make } = await setup('Preview scope')
  const page = await make('Scoped')
  const res = await H.preview.GET(req(`pages/${page.id}/preview`), ctx(page.id))
  expect(res.status).toBe(400)
})

it('answers a title, a plain excerpt and the tags of a page', async () => {
  const { scope, make } = await setup('Preview body')
  const page = await make('Alpha', '#alpha #beta\n\nSome **bold** text here.')
  const res = await H.preview.GET(req(`pages/${page.id}/preview?${scope}`), ctx(page.id))
  expect(res.status).toBe(200)
  const { preview } = await res.json()
  expect(preview.state).toBe('ok')
  expect(preview.title).toBe('Alpha')
  expect(preview.excerpt).toBe('#alpha #beta\n\nSome bold text here.')
  expect(preview.tags).toEqual(['alpha', 'beta'])
})

it('hides the title and the text of a locked page', async () => {
  const { scope, make } = await setup('Preview locked')
  const page = await make('Secret', 'Nothing to see')
  await H.detail.PATCH(req(`pages/${page.id}?${scope}`, 'PATCH', { locked: true }), ctx(page.id))
  const res = await H.preview.GET(req(`pages/${page.id}/preview?${scope}`), ctx(page.id))
  expect(res.status).toBe(200)
  const { preview } = await res.json()
  expect(preview).toEqual({ state: 'locked', title: '', excerpt: '', tags: [] })
})

it('404s for a page id with no row, and answers no card at all', async () => {
  const { scope } = await setup('Preview missing')
  const res = await H.preview.GET(
    req(`pages/does-not-exist/preview?${scope}`),
    ctx('does-not-exist'),
  )
  // The page access check reads the page before the handler does, so an id with no row is the
  // same 404 as any other missing page (ruled in #3055): a preview is not a way to ask whether an
  // id exists, and a card in the body would answer that question anyway. The missing CARD state
  // stays for a page in the trash, which the next case covers.
  expect(res.status).toBe(404)
  expect(await res.json()).not.toHaveProperty('preview')
})

it('answers the missing state for a page in the trash', async () => {
  const { scope, make } = await setup('Preview trashed')
  const page = await make('Gone', 'Text')
  await H.detail.DELETE(req(`pages/${page.id}?${scope}`, 'DELETE'), ctx(page.id))
  const res = await H.preview.GET(req(`pages/${page.id}/preview?${scope}`), ctx(page.id))
  expect(res.status).toBe(200)
  const { preview } = await res.json()
  expect(preview.state).toBe('missing')
})

it('400s for an excerpt limit outside 1 to 300', async () => {
  const { scope, make } = await setup('Preview limit')
  const page = await make('Limited', 'Text')
  for (const max of ['0', '301', 'abc', '1.5']) {
    const res = await H.preview.GET(
      req(`pages/${page.id}/preview?${scope}&max=${max}`),
      ctx(page.id),
    )
    expect(res.status, `max=${max}`).toBe(400)
  }
})

it('honours a shorter excerpt limit', async () => {
  const { scope, make } = await setup('Preview short')
  const page = await make('Short', 'abcdefghij')
  const res = await H.preview.GET(req(`pages/${page.id}/preview?${scope}&max=4`), ctx(page.id))
  const { preview } = await res.json()
  expect(preview.excerpt).toBe('abcd')
})
