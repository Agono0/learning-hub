/**
 * A key pinned to one workspace is refused where the query or body names another (#3458).
 *
 * `readQuery` and `readJson` hold a key to its pin after `requirePrincipal` has run on the request.
 * Before this, a handler that tied the caller to the workspace by actor id alone
 * (`assertMemberClaim`, `memberIdForActor`) answered for the owner's actor, and the owner holds a
 * seat in every workspace, so an owner's key pinned to A passed for B.
 *
 * Real handlers, real keys, no stubs. The routes below are two of the 34 that had no pin check.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-keypin-')), 'k.db')

let owner: TestOwner
let wsA: string
let wsB: string
let keyA: string

let AUDIT: typeof import('../src/server/handlers/admin/audit/route')
let DELETE_WS: typeof import('../src/server/handlers/admin/workspace/delete/route')
let GOVERNANCE: typeof import('../src/server/handlers/online/library/governance/route')
let INVITES: typeof import('../src/server/handlers/workspaces/invites/route')

const asKey = (key: string, path: string, init: RequestInit = {}): Request =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  AUDIT = await import('../src/server/handlers/admin/audit/route')
  DELETE_WS = await import('../src/server/handlers/admin/workspace/delete/route')
  GOVERNANCE = await import('../src/server/handlers/online/library/governance/route')
  INVITES = await import('../src/server/handlers/workspaces/invites/route')
  owner = await makeTestOwner()
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Pin A')
  wsB = make('Pin B')
  keyA = db.apiKeysRepo.createApiKey({
    workspaceId: wsA,
    principalId: owner.actorId,
    label: 'pinned to A',
    scopes: ['page:read'],
  }).value
})

describe('a key pinned to A, naming B', () => {
  it('is refused on a query route that had no pin check', async () => {
    const res = await AUDIT.GET(asKey(keyA, `/api/admin/audit?workspaceId=${wsB}`))
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })

  it('is refused on a body route that had no pin check, and nothing is scheduled', async () => {
    const res = await DELETE_WS.POST(
      asKey(
        keyA,
        '/api/admin/workspace/delete',
        post({ workspaceId: wsB, actorId: owner.actorId, typedName: 'Pin B' }),
      ),
    )
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
    const { pendingWorkspaceDeletion } = await import('@learning-hub/db')
    expect(pendingWorkspaceDeletion(wsB)).toBeFalsy()
  })
})

describe('what the seam leaves alone', () => {
  it('a key naming its own workspace is not refused as wrong_workspace', async () => {
    const res = await AUDIT.GET(asKey(keyA, `/api/admin/audit?workspaceId=${wsA}`))
    expect(await codeOf(res)).not.toBe('wrong_workspace')
  })

  it('the owner session naming either workspace is not refused as wrong_workspace', async () => {
    for (const ws of [wsA, wsB]) {
      const res = await AUDIT.GET(owner.request(`/api/admin/audit?workspaceId=${ws}`))
      expect(await codeOf(res)).not.toBe('wrong_workspace')
    }
  })

  it('a schema default is not a workspace the caller named', async () => {
    // The library governance body defaults `workspaceId` to 'default'. A key that omits it must not
    // be refused for a value it never sent.
    const res = await GOVERNANCE.POST(asKey(keyA, '/api/online/library/governance', post({})))
    expect(await codeOf(res)).not.toBe('wrong_workspace')
  })
})

describe('workspaces/invites GET, which parsed its query by hand before it went through readQuery', () => {
  // viewerId names a workspace MEMBER row, so each workspace gets the owner's own row id.
  let viewerA: string
  let viewerB: string
  const list = async (who: 'key' | 'owner', ws: string, viewer: string) => {
    const path = `/api/workspaces/invites?workspaceId=${ws}&viewerId=${viewer}`
    return INVITES.GET(who === 'key' ? asKey(keyA, path) : owner.request(path))
  }

  beforeAll(async () => {
    const { memberIdForActor } = await import('@learning-hub/db')
    viewerA = memberIdForActor(wsA, owner.actorId) as string
    viewerB = memberIdForActor(wsB, owner.actorId) as string
  })

  it('refuses a key pinned to A that names B, though the owner actor holds a seat in B', async () => {
    expect(viewerB).toBeTruthy()
    const res = await list('key', wsB, viewerB)
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('wrong_workspace')
  })

  it('refuses the key for its own workspace as well: the list is admin-only', async () => {
    // Not the pin. The list reads the member roster, which guard.ts:145 files as admin-only, and
    // no scope in SCOPE_CAPABILITIES grants `members.read`, so a key cannot hold it however it was
    // minted. The refusal here is the capability; the pin is the test above.
    const res = await list('key', wsA, viewerA)
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('capability_missing')
  })

  it('answers the owner session for the other workspace', async () => {
    expect((await list('owner', wsB, viewerB)).status).toBe(200)
  })
})
