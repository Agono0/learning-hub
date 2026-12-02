/**
 * HIS-025 rules 6 and 7 on the wire: the diff route answers counts with `truncated`, sends the whole
 * diff as a file when asked for a download, and refuses an anonymous caller.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'diffscale-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  list: typeof import('@/server/handlers/pages/[id]/history/route')
  one: typeof import('@/server/handlers/pages/[id]/history/[version]/route')
  diff: typeof import('@/server/handlers/pages/[id]/history/diff/route')
}
const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...headers,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string, version = '1') => ({ params: Promise.resolve({ id, version }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    list: await import('@/server/handlers/pages/[id]/history/route'),
    one: await import('@/server/handlers/pages/[id]/history/[version]/route'),
    diff: await import('@/server/handlers/pages/[id]/history/diff/route'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'First\n\nKeep' }))
  ).json()
  await H.detail.PATCH(
    req(`pages/${page.id}?${scope}`, 'PATCH', { markdown: 'Second\n\nKeep' }),
    ctx(page.id),
  )
  return { scope, id: page.id as string, workspaceId: workspace.id as string }
}

it('answers counts and `truncated` with every diff', async () => {
  const { scope, id } = await setup('Diff summary')
  const body = await (
    await H.diff.GET(req(`pages/${id}/history/diff?${scope}&from=1&to=2`), ctx(id))
  ).json()
  expect(body.truncated).toBe(false)
  expect(body.summary).toEqual({
    added: 1,
    removed: 1,
    moved: 0,
    changed: 0,
    unchanged: 1,
    formattingOnly: 0,
    touched: 2,
  })
  expect(body.diff.added.map((entry: { after: string }) => entry.after)).toEqual(['Second'])
})

it('sends the same diff as a file when `download=1`, named for the pair', async () => {
  const { scope, id } = await setup('Diff download')
  const res = await H.diff.GET(
    req(`pages/${id}/history/diff?${scope}&from=1&to=2&download=1`),
    ctx(id),
  )
  expect(res.status).toBe(200)
  expect(res.headers.get('content-disposition')).toBe(
    `attachment; filename="page-${id}-v1-to-v2.diff.json"`,
  )
  expect(res.headers.get('content-type')).toContain('application/json')
  const body = await res.json()
  expect(body.diff.removed.map((entry: { before: string }) => entry.before)).toEqual(['First'])
  expect(body.summary.touched).toBe(2)
})

it('names a download against the body now `now` instead of a version', async () => {
  const { scope, id } = await setup('Diff download now')
  const res = await H.diff.GET(req(`pages/${id}/history/diff?${scope}&from=1&download=1`), ctx(id))
  expect(res.headers.get('content-disposition')).toBe(
    `attachment; filename="page-${id}-v1-to-v-now.diff.json"`,
  )
  const body = await res.json()
  expect(body.to).toBeNull()
})

it('refuses an anonymous caller on the history read routes', async () => {
  const { scope, id } = await setup('Diff identity')
  const bare: Record<string, string> = { host: 'localhost' }
  const diff = await H.diff.GET(
    req(`pages/${id}/history/diff?${scope}&from=1&to=2`, 'GET', undefined, bare),
    ctx(id),
  )
  expect(diff.status).toBe(401)
  expect((await diff.json()).code).toBe('auth_required')
  const list = await H.list.GET(
    req(`pages/${id}/history?${scope}`, 'GET', undefined, bare),
    ctx(id),
  )
  expect(list.status).toBe(401)
  const one = await H.one.GET(
    req(`pages/${id}/history/1?${scope}`, 'GET', undefined, bare),
    ctx(id, '1'),
  )
  expect(one.status).toBe(401)
})
