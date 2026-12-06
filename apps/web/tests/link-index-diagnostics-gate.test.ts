/**
 * The link index diagnostics route: reading the numbers is open to a member, and the three actions
 * that change the index (prune-orphans, rebuild-workspace, repair-corruption) need the
 * `content.edit` capability. A read-scoped key gets the read and a 403 on every action; a key cannot be minted with the
 * capability at all (it is not a known scope), so the actions are the owner's alone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

const scope = vi.hoisted(() => ({ workspaceId: '' }))

// The db side effects are wrapped so a test can assert they never ran. The real functions still run.
//
// Two leaves, not the package index (#4814): the route imports `pruneLinkIndexRows` and
// `rebuildLinkIndex` from `@learning-hub/db/repos/link-index` and `quarantineIndexRows` from
// `@learning-hub/db/repos/link-index-quarantine`, so an index mock wrapped nothing the route could
// reach and the positive control below was the assertion that failed. Each leaf keeps its real
// exports; only the verbs the route takes are wrapped, and the spies are read from the leaves.
vi.mock('@learning-hub/db/repos/link-index', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/link-index')>()
  return {
    ...real,
    pruneLinkIndexRows: vi.fn(real.pruneLinkIndexRows),
    rebuildLinkIndex: vi.fn(real.rebuildLinkIndex),
  }
})
vi.mock('@learning-hub/db/repos/link-index-quarantine', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/link-index-quarantine')>()
  return { ...real, quarantineIndexRows: vi.fn(real.quarantineIndexRows) }
})

// The viewer key is pinned to an auth workspace, whose id never passes the page-workspace id check,
// so the real pageScope would answer 400 before any side effect and a deleted gate would look
// harmless. This test is about the gate line, so pageScope is told which workspace the request
// names; requirePrincipal, the capability check and the handler are the real ones.
// Drop this mock when principalActive returns true for page workspaces: the api_key path passes
// allowPage false today (packages/db/src/repos/owner-auth.ts:294, defined at :323).
vi.mock('@/server/handlers/pages/_collab', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/server/handlers/pages/_collab')>()),
  pageScope: () => scope.workspaceId,
}))

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'linkgate-')), 'db.sqlite')

const ACTIONS = ['prune-orphans', 'rebuild-workspace', 'repair-corruption'] as const

let db: typeof import('@learning-hub/db')
let linkIndex: typeof import('@learning-hub/db/repos/link-index')
let quarantine: typeof import('@learning-hub/db/repos/link-index-quarantine')
let route: typeof import('@/server/handlers/link-index/diagnostics/route')
let owner: TestOwner
let workspaceId: string
let viewerKey: string
let keyWorkspaceId: string

beforeAll(async () => {
  route = await import('@/server/handlers/link-index/diagnostics/route')
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  linkIndex = await import('@learning-hub/db/repos/link-index')
  quarantine = await import('@learning-hub/db/repos/link-index-quarantine')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('http://localhost:3000/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Gate' },
    }),
  )
  workspaceId = (await created.json()).workspace.id
  scope.workspaceId = workspaceId
  // A key is pinned to an auth workspace; the owner holds a seat in it.
  keyWorkspaceId = db.createWorkspace({
    name: 'Gate keys',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const mint = (label: string, scopes: string[]) =>
    db.apiKeysRepo.createApiKey({
      workspaceId: keyWorkspaceId,
      principalId: owner.actorId,
      label,
      scopes,
    }).value
  viewerKey = mint('viewer', ['page:read'])
})

const url = () => `http://localhost:3000/api/link-index/diagnostics?workspaceId=${workspaceId}`
const asKey = (key: string, method: string, body?: unknown) =>
  new Request(`http://localhost:3000/api/link-index/diagnostics?workspaceId=${keyWorkspaceId}`, {
    method,
    headers: {
      host: 'localhost:3000',
      authorization: `Bearer ${key}`,
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const asOwner = (method: string, body?: unknown) =>
  owner.request(url(), { method, ...(body === undefined ? {} : { json: body }) })

it('does not let a key be minted with the manage capability', async () => {
  expect(() =>
    db.apiKeysRepo.createApiKey({
      workspaceId: keyWorkspaceId,
      principalId: owner.actorId,
      label: 'm',
      scopes: ['content.edit'],
    }),
  ).toThrow(/Unknown scope/)
})

describe('read', () => {
  // GET is unchanged by this gate; only the owner read is asserted here.
  it('lets the owner read the numbers', async () => {
    expect((await route.GET(asOwner('GET'))).status).toBe(200)
  })
})

describe.each(ACTIONS)('%s', (action) => {
  beforeEach(() => {
    vi.mocked(linkIndex.pruneLinkIndexRows).mockClear()
    vi.mocked(linkIndex.rebuildLinkIndex).mockClear()
    vi.mocked(quarantine.quarantineIndexRows).mockClear()
  })
  const noSideEffect = () => {
    expect(linkIndex.pruneLinkIndexRows).not.toHaveBeenCalled()
    expect(linkIndex.rebuildLinkIndex).not.toHaveBeenCalled()
    expect(quarantine.quarantineIndexRows).not.toHaveBeenCalled()
  }
  it('is refused to a read-scoped key with 403 capability_missing', async () => {
    const res = await route.POST(asKey(viewerKey, 'POST', { action }))
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).toContain('capability_missing')
    noSideEffect()
  })
  it('is refused with 401 when nobody is signed in', async () => {
    const res = await route.POST(
      new Request(url(), {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ action }),
      }),
    )
    expect(res.status).toBe(401)
    noSideEffect()
  })
  it('runs for the owner', async () => {
    expect((await route.POST(asOwner('POST', { action }))).status).toBe(200)
    // Positive control: the spies do see the real call. Repair only touches rows when the check
    // finds damage, and this workspace has none, so it is the one verb with nothing to observe.
    if (action === 'prune-orphans') expect(linkIndex.pruneLinkIndexRows).toHaveBeenCalled()
    if (action === 'rebuild-workspace') expect(linkIndex.rebuildLinkIndex).toHaveBeenCalled()
  })
})
