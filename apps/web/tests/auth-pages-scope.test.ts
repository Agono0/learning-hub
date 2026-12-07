/**
 * The page surface takes a principal through `pageScope` (spec 04, PRM-080).
 *
 * Every page, comment, permission, guest, history, block, link, access-request and database
 * route reads its workspace through `pageScope`, so the session check lives there: 401 without a
 * principal, before the parameter is judged; 400 for a malformed workspace id; 403
 * `wrong_workspace` for a principal with no seat. These routes previously answered an anonymous
 * caller with another workspace's pages and accepted comments into it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'pagescope-')), 'db.sqlite')

const WS = '7f3a1c2e9b4d4f6a8c0e1d2b3a4f5c6d'
const PG = '01JPRB3PG0000000000000000A'

const LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  'pages/route': () => import('../src/server/handlers/pages/route'),
  'pages/[id]/route': () => import('../src/server/handlers/pages/[id]/route'),
  'pages/[id]/comments/route': () => import('../src/server/handlers/pages/[id]/comments/route'),
  'pages/[id]/permissions/route': () =>
    import('../src/server/handlers/pages/[id]/permissions/route'),
  'pages/[id]/audit/route': () => import('../src/server/handlers/pages/[id]/audit/route'),
  'pages/[id]/blocks/route': () => import('../src/server/handlers/pages/[id]/blocks/route'),
  'pages/[id]/links/route': () => import('../src/server/handlers/pages/[id]/links/route'),
  'pages/[id]/access-requests/route': () =>
    import('../src/server/handlers/pages/[id]/access-requests/route'),
  'pages/[id]/history/route': () => import('../src/server/handlers/pages/[id]/history/route'),
  'pages/[id]/guests/route': () => import('../src/server/handlers/pages/[id]/guests/route'),
  'databases/[id]/rows/route': () => import('../src/server/handlers/databases/[id]/rows/route'),
}

const CASES: { mod: string; method: string; path: string; body?: unknown }[] = [
  { mod: 'pages/route', method: 'GET', path: '/api/pages' },
  { mod: 'pages/[id]/route', method: 'GET', path: `/api/pages/${PG}` },
  { mod: 'pages/[id]/comments/route', method: 'GET', path: `/api/pages/${PG}/comments` },
  {
    mod: 'pages/[id]/comments/route',
    method: 'POST',
    path: `/api/pages/${PG}/comments`,
    body: { body: 'x' },
  },
  { mod: 'pages/[id]/permissions/route', method: 'GET', path: `/api/pages/${PG}/permissions` },
  { mod: 'pages/[id]/audit/route', method: 'GET', path: `/api/pages/${PG}/audit` },
  { mod: 'pages/[id]/blocks/route', method: 'GET', path: `/api/pages/${PG}/blocks` },
  { mod: 'pages/[id]/links/route', method: 'GET', path: `/api/pages/${PG}/links` },
  {
    mod: 'pages/[id]/access-requests/route',
    method: 'GET',
    path: `/api/pages/${PG}/access-requests`,
  },
  { mod: 'pages/[id]/history/route', method: 'GET', path: `/api/pages/${PG}/history` },
  { mod: 'pages/[id]/guests/route', method: 'GET', path: `/api/pages/${PG}/guests` },
  {
    mod: 'databases/[id]/rows/route',
    method: 'GET',
    path: '/api/databases/01JPRB3DB00000000000000000/rows',
  },
]

async function call(
  mod: string,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const h = await LOADERS[mod]!()
  const fn = h[method] as
    | ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>)
    | undefined
  if (!fn) throw new Error(`${mod} exports no ${method}`)
  const init: RequestInit = { method, headers: { host: 'localhost:3000', ...headers } }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    ;(init.headers as Record<string, string>)['content-type'] = 'application/json'
  }
  return fn(new Request(`http://localhost:3000${path}?workspaceId=${WS}`, init), {
    params: Promise.resolve({ id: PG }),
  })
}

it('every page-surface route refuses an anonymous caller on identity', async () => {
  const failures: string[] = []
  for (const c of CASES) {
    const res = await call(c.mod, c.method, c.path, {}, c.body)
    if (res.status !== 401) failures.push(`${c.method} ${c.path} -> ${res.status}`)
  }
  expect(failures).toEqual([])
})

it('a malformed workspace id is still a 400 once the caller is known', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  const h = await LOADERS['pages/route']!()
  const fn = h.GET as (
    req: Request,
    ctx: { params: Promise<Record<string, string>> },
  ) => Promise<Response>
  const res = await fn(
    new Request('http://localhost:3000/api/pages?workspaceId=not-a-ulid', {
      method: 'GET',
      headers: { host: 'localhost:3000', cookie: owner.cookie },
    }),
    { params: Promise.resolve({}) },
  )
  expect(res.status).toBe(400)
})

it('the owner gets the workspace pages', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const { getDb, pageWorkspaces, workspaces } = await import('@learning-hub/db')
  const owner = await makeTestOwner()
  const db = getDb()
  if (
    !db
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === WS)
  )
    db.insert(workspaces)
      .values({
        id: WS,
        name: 'probe',
        slug: 'probe-ws',
        createdBy: owner.actorId,
        createdWith: {},
        createdAt: new Date().toISOString(),
      })
      .run()
  if (
    !db
      .select()
      .from(pageWorkspaces)
      .all()
      .find((w) => w.id === WS)
  )
    db.insert(pageWorkspaces).values({ id: WS, name: 'probe', createdAt: Date.now() }).run()

  const h = await LOADERS['pages/route']!()
  const fn = h.GET as (
    req: Request,
    ctx: { params: Promise<Record<string, string>> },
  ) => Promise<Response>
  const res = await fn(
    new Request(`http://localhost:3000/api/pages?workspaceId=${WS}`, {
      method: 'GET',
      headers: { host: 'localhost:3000', cookie: owner.cookie },
    }),
    { params: Promise.resolve({}) },
  )
  expect(res.status).toBe(200)
})

async function listPages(headers: Record<string, string>, workspaceId: string) {
  const h = await LOADERS['pages/route']!()
  const fn = h.GET as (
    req: Request,
    ctx: { params: Promise<Record<string, string>> },
  ) => Promise<Response>
  return fn(
    new Request(`http://localhost:3000/api/pages?workspaceId=${workspaceId}`, {
      method: 'GET',
      headers: { host: 'localhost:3000', ...headers },
    }),
    { params: Promise.resolve({}) },
  )
}

it('a principal with no seat in the workspace gets 403 wrong_workspace', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  // Well-formed, but no workspace with this id exists, so nobody holds a seat in it.
  const res = await listPages({ cookie: owner.cookie }, '9c5d3e4a1b6f4b8c0e2a3f4d5c6b7a81')
  expect(res.status).toBe(403)
  expect(((await res.json()) as { code?: string }).code).toBe('wrong_workspace')
})

it('a key pinned to another workspace gets 403 wrong_workspace here', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const { mintRestrictedKey } = await import('./helpers/restricted-principal')
  const owner = await makeTestOwner()
  const key = mintRestrictedKey(owner)
  expect(key.workspaceId).not.toBe(WS)
  const res = await listPages(key.headers, WS)
  expect(res.status).toBe(403)
  expect(((await res.json()) as { code?: string }).code).toBe('wrong_workspace')
})
it('refuses a call that omits the need, instead of falling back to read access', async () => {
  const mod = (await LOADERS['pages/route']()) as {
    pageScope: (req: Request, need: string) => string
  }
  const oneArgument = mod.pageScope as unknown as (req: Request) => string
  expect(() => oneArgument(new Request(`http://localhost/api/pages?workspaceId=${WS}`))).toThrow(
    /needs the need/,
  )
})
