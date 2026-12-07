/**
 * The workspace-scoped reads and writes take a principal and a seat (spec 04, PRM-080).
 *
 * Each route names a `workspaceId` in its query. Before this guard an anonymous caller got the
 * workspace's pages, bookmarks, databases, vault export and backup; now it gets 401, and a
 * principal with no seat in that workspace gets 403 `wrong_workspace`. The gate is the real
 * `requirePrincipal` plus the real seat lookup, never a stub.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'wsscope-')), 'db.sqlite')

const WS_MINE = '7f3a1c2e9b4d4f6a8c0e1d2b3a4f5c6d'
const WS_OTHER = '8a4b2d3f0c5e4a7b9d1f2e3c4b5a6f70'
const MEMBER = 'member_probe_actor'

/** A workspace row so `pageScope` and the core page checks find it. */
async function seedWorkspaces(ownerActorId: string) {
  const { getDb, pageWorkspaces, workspaceMembers, workspaces } = await import('@learning-hub/db')
  const db = getDb()
  for (const id of [WS_MINE, WS_OTHER]) {
    const existing = db
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === id)
    if (!existing)
      db.insert(workspaces)
        .values({
          id,
          name: `probe ${id}`,
          slug: `probe-${id.toLowerCase()}`,
          createdBy: ownerActorId,
          createdWith: {},
          createdAt: new Date().toISOString(),
        })
        .run()
    const pageWs = db
      .select()
      .from(pageWorkspaces)
      .all()
      .find((w) => w.id === id)
    if (!pageWs)
      db.insert(pageWorkspaces)
        .values({ id, name: `probe ${id}`, createdAt: Date.now() })
        .run()
  }
  const existingMember = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.id === MEMBER)
  if (!existingMember)
    db.insert(workspaceMembers)
      .values({
        id: MEMBER,
        workspaceId: WS_MINE,
        email: 'member@example.com',
        displayName: 'Member',
        role: 'editor',
        state: 'active',
        removedAt: null,
      })
      .run()
  return ownerActorId
}

const ROUTES: { mod: string; method: string; path: string; body?: unknown }[] = [
  { mod: 'bookmarks/route', method: 'GET', path: '/api/bookmarks' },
  {
    mod: 'bookmarks/route',
    method: 'POST',
    path: '/api/bookmarks',
    body: { kind: 'url', target: 'https://example.com' },
  },
  { mod: 'databases/route', method: 'GET', path: '/api/databases' },
  { mod: 'databases/route', method: 'POST', path: '/api/databases', body: { title: 'probe' } },
  { mod: 'home/route', method: 'GET', path: '/api/home' },
  { mod: 'admin/settings/route', method: 'GET', path: '/api/admin/settings' },
  { mod: 'admin/roles/route', method: 'GET', path: '/api/admin/roles' },
  { mod: 'vault/export/route', method: 'GET', path: '/api/vault/export' },
  { mod: 'backup/workspace/route', method: 'GET', path: '/api/backup/workspace' },
  { mod: 'backup/run/route', method: 'GET', path: '/api/backup/run' },
  { mod: 'backup/health/route', method: 'GET', path: '/api/backup/health' },
  { mod: 'backup/schedule/route', method: 'GET', path: '/api/backup/schedule' },
  {
    mod: 'backup/restore-plan/route',
    method: 'POST',
    path: '/api/backup/restore-plan',
    body: { source: 'x' },
  },
]

const LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  'bookmarks/route': () => import('../src/server/handlers/bookmarks/route'),
  'databases/route': () => import('../src/server/handlers/databases/route'),
  'home/route': () => import('../src/server/handlers/home/route'),
  'admin/settings/route': () => import('../src/server/handlers/admin/settings/route'),
  'admin/roles/route': () => import('../src/server/handlers/admin/roles/route'),
  'vault/export/route': () => import('../src/server/handlers/vault/export/route'),
  'backup/workspace/route': () => import('../src/server/handlers/backup/workspace/route'),
  'backup/run/route': () => import('../src/server/handlers/backup/run/route'),
  'backup/health/route': () => import('../src/server/handlers/backup/health/route'),
  'backup/schedule/route': () => import('../src/server/handlers/backup/schedule/route'),
  'backup/restore-plan/route': () => import('../src/server/handlers/backup/restore-plan/route'),
}

async function call(
  mod: string,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const h = (await LOADERS[mod]!()) as Record<string, unknown>
  const fn = h[method] as
    | ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>)
    | undefined
  if (!fn) throw new Error(`${mod} exports no ${method}`)
  const init: RequestInit = { method, headers: { host: 'localhost:3000', ...headers } }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    ;(init.headers as Record<string, string>)['content-type'] = 'application/json'
  }
  return fn(new Request(`http://localhost:3000${path}?workspaceId=${WS_MINE}`, init), {
    params: Promise.resolve({}),
  })
}

it('an anonymous caller is refused on identity, not on its parameters', async () => {
  const failures: string[] = []
  for (const r of ROUTES) {
    const res = await call(r.mod, r.method, r.path, {}, r.body)
    if (res.status !== 401) failures.push(`${r.method} ${r.path} -> ${res.status}`)
  }
  expect(failures).toEqual([])
})

it('a principal with no seat in the named workspace is refused 403', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const { requireWorkspaceMember } = await import('../src/lib/auth')
  const { ApiError } = await import('../src/lib/api')
  const owner = await makeTestOwner()
  await seedWorkspaces(owner.actorId)

  const stranger = {
    actorId: 'actor_with_no_seat',
    workspaceId: null,
    capabilities: ['*'],
    isOwner: false,
    via: 'session' as const,
  }
  let thrown: unknown = null
  try {
    requireWorkspaceMember(stranger, WS_MINE)
  } catch (err) {
    thrown = err
  }
  expect(thrown).toBeInstanceOf(ApiError)
  expect((thrown as InstanceType<typeof ApiError>).status).toBe(403)
  expect((thrown as InstanceType<typeof ApiError>).code).toBe('wrong_workspace')

  // The owner holds a seat in every workspace that exists, so the same call passes for them.
  expect(
    requireWorkspaceMember(
      {
        actorId: owner.actorId,
        workspaceId: null,
        capabilities: ['*'],
        isOwner: true,
        via: 'session' as const,
      },
      WS_OTHER,
    ).actorId,
  ).toBe(owner.actorId)
})

it('the owner keeps a seat in every workspace that exists', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  await seedWorkspaces(owner.actorId)
  const res = await owner.request(`/api/home?workspaceId=${WS_OTHER}`)
  const h = (await import('../src/server/handlers/home/route')) as Record<string, unknown>
  const out = await (
    h.GET as (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>
  )(res, {
    params: Promise.resolve({}),
  })
  expect(out.status).toBe(200)
})

it('a key is pinned: it passes only in its own workspace, a session is not pinned', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const { requireWorkspaceMember } = await import('../src/lib/auth')
  const { ApiError } = await import('../src/lib/api')
  const owner = await makeTestOwner()
  await seedWorkspaces(owner.actorId)
  const key = (pin: string | null) => ({
    actorId: owner.actorId,
    workspaceId: pin,
    capabilities: ['*'],
    isOwner: true,
    via: 'api_key' as const,
    keyId: 'key-1',
  })
  const refusal = (fn: () => unknown) => {
    try {
      fn()
    } catch (err) {
      return err
    }
    return null
  }
  // Pinned to WS_MINE: allowed there, refused on the owner's other workspace.
  expect(requireWorkspaceMember(key(WS_MINE), WS_MINE).keyId).toBe('key-1')
  const other = refusal(() => requireWorkspaceMember(key(WS_MINE), WS_OTHER))
  expect(other).toBeInstanceOf(ApiError)
  expect((other as InstanceType<typeof ApiError>).status).toBe(403)
  expect((other as InstanceType<typeof ApiError>).code).toBe('wrong_workspace')
  // A key with no pin is refused, not let through.
  const unpinned = refusal(() => requireWorkspaceMember(key(null), WS_MINE))
  expect((unpinned as InstanceType<typeof ApiError>).code).toBe('wrong_workspace')
  // A session for the same owner has no pin and still reaches any workspace it has a seat in.
  expect(
    requireWorkspaceMember(
      {
        actorId: owner.actorId,
        workspaceId: null,
        capabilities: ['*'],
        isOwner: true,
        via: 'session' as const,
      },
      WS_OTHER,
    ).actorId,
  ).toBe(owner.actorId)
})
