/**
 * GET /api/pages/dead-ends (spec 05.17, KNW-313): a page that links to nothing is a dead end,
 * stubs and trashed pages are exempt with their reason, the most linked dead end sorts first, and
 * the suggestions are pages the dead end names but never links.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'deadends-')), 'db.sqlite')

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  deadEnds: typeof import('@/server/handlers/pages/dead-ends/route')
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

const WORDS =
  'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega longform'

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    deadEnds: await import('@/server/handlers/pages/dead-ends/route'),
  }
})

async function workspace(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return `workspaceId=${workspace.id}`
}
const makePage = async (scope: string, title: string, markdown: string) => {
  const res = await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown }))
  const body = await res.json()
  return body.page.id as string
}

it('lists a page that links to nothing, and not one that links out', async () => {
  const scope = await workspace('Dead ends basic')
  await makePage(scope, 'Target Page', WORDS)
  await makePage(scope, 'Linked Out', `${WORDS}\n\nSee [[Target Page]].`)
  await makePage(scope, 'Lonely Page', WORDS)
  const body = await (await H.deadEnds.GET(req(`pages/dead-ends?${scope}`))).json()
  const titles = body.deadEnds.map((r: { title: string }) => r.title)
  expect(titles).toContain('Lonely Page')
  expect(titles).not.toContain('Linked Out')
  // The target has an incoming link but no outgoing one: it is still a dead end, first by incoming.
  expect(titles[0]).toBe('Target Page')
  expect(body.deadEnds[0].incoming).toBe(1)
})

it('exempts stubs with their reason', async () => {
  const scope = await workspace('Dead ends stub')
  await makePage(scope, 'Tiny Page', 'two words')
  const body = await (await H.deadEnds.GET(req(`pages/dead-ends?${scope}`))).json()
  expect(body.deadEnds).toEqual([])
  expect(body.exempt).toHaveLength(1)
  expect(body.exempt[0].reason).toBe('stub')
})

it('suggests the pages a dead end names but never links', async () => {
  const scope = await workspace('Dead ends suggest')
  await makePage(scope, 'Quantum Notes', WORDS)
  await makePage(scope, 'Reader Page', `${WORDS}\n\nThis mentions Quantum Notes without a link.`)
  const body = await (await H.deadEnds.GET(req(`pages/dead-ends?${scope}`))).json()
  const reader = body.deadEnds.find((r: { title: string }) => r.title === 'Reader Page')
  expect(reader.suggestions.map((s: { title: string }) => s.title)).toContain('Quantum Notes')
})
