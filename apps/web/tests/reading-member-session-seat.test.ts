/**
 * A member session reaches the reading API for its own workspace's sources (a member of a workspace could not read its own sources).
 *
 * Driven before the fix: alice is a member of workspace A and owns source SA in it, and
 * `GET /api/reading/SA` with her own session answered `403 {"code":"not_owner"}`. The routes asked
 * `requirePrincipal` for a capability before reading the row, and a member session holds no
 * capabilities of its own by design, so every member was refused at the door and never reached the
 * seat check that would have admitted them.
 *
 * The three cases below are the whole contract: a member acting inside its own workspace passes, a
 * member reaching outside it gets the same 404 a missing row gets, and the owner keeps working.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { hashSessionToken } from '@learning-hub/core/auth/index'
import { createSource, getDb, userSessions, workspaceMembers } from '@learning-hub/db'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-member-')), 'db.sqlite')

const A = 'ws-member-a'
const B = 'ws-member-b'
const ALICE = 'actor-alice'
const ALICE_TOKEN = `lhs_${'a'.repeat(43)}`
const BOB = 'actor-bob'
const BOB_TOKEN = `lhs_${'b'.repeat(43)}`

let owner: TestOwner
let route: typeof import('@/server/handlers/reading/[id]/route')
let sourceInA = 0
let sourceInB = 0

function as(token: string, path: string, method = 'GET', body?: unknown) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: {
      cookie: `lh_session=${token}`,
      host: 'localhost',
      origin: 'http://localhost',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const asAlice = (path: string, method = 'GET', body?: unknown) =>
  as(ALICE_TOKEN, path, method, body)

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/reading/[id]/route')
  owner = await makeTestOwner()

  // Two live tenant workspaces. A seats alice as an editor; B does not seat her at all, which is
  // the crossing case.
  seatWorkspace(A)
  seatWorkspace(B)
  const now = new Date().toISOString()
  getDb()
    .insert(workspaceMembers)
    .values({
      id: 'm-alice',
      workspaceId: A,
      actorId: ALICE,
      email: 'alice@studio.test',
      displayName: 'Alice',
      role: 'editor',
      state: 'active',
      joinedAt: now,
    })
    .run()
  // A viewer in the same workspace: the seat admits them, the role is what stops a write.
  getDb()
    .insert(workspaceMembers)
    .values({
      id: 'm-bob',
      workspaceId: A,
      actorId: BOB,
      email: 'bob@studio.test',
      displayName: 'Bob',
      role: 'viewer',
      state: 'active',
      joinedAt: now,
    })
    .run()
  getDb()
    .insert(userSessions)
    .values({
      id: 'sess-bob',
      actorId: BOB,
      kind: 'browser',
      deviceLabel: 'test',
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      workspaceId: A,
      tokenHash: hashSessionToken(BOB_TOKEN),
    })
    .run()

  // A session for alice, the way the sign-in path would make one: only the hash is stored.
  getDb()
    .insert(userSessions)
    .values({
      id: 'sess-alice',
      actorId: ALICE,
      kind: 'browser',
      deviceLabel: 'test',
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      workspaceId: A,
      tokenHash: hashSessionToken(ALICE_TOKEN),
    })
    .run()

  sourceInA = createSource({ title: 'alice own', content: 'x', workspaceId: A }).id
  sourceInB = createSource({ title: 'b workspace', content: 'y', workspaceId: B }).id
})

describe('a member session on the reading API', () => {
  it('reads a source in its own workspace', async () => {
    const res = await route.GET(asAlice(`/api/reading/${sourceInA}`), {
      params: Promise.resolve({ id: String(sourceInA) }),
    })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { source?: { title?: string } }).source?.title).toBe('alice own')
  })

  it('gets the same 404 a missing row gets when it reaches another workspace', async () => {
    const crossing = await route.GET(asAlice(`/api/reading/${sourceInB}`), {
      params: Promise.resolve({ id: String(sourceInB) }),
    })
    expect(crossing.status).toBe(404)
    expect(((await crossing.json()) as { code?: string }).code).toBe('not_found')

    // A row that does not exist answers identically, so the two cannot be told apart.
    const missing = await route.GET(asAlice('/api/reading/999999'), {
      params: Promise.resolve({ id: '999999' }),
    })
    expect(missing.status).toBe(404)
    expect(((await missing.json()) as { code?: string }).code).toBe('not_found')
  })

  it('keeps the owner working', async () => {
    const res = await route.GET(
      owner.request(`/api/reading/${sourceInA}`, { headers: ownerHeaders() }),
      { params: Promise.resolve({ id: String(sourceInA) }) },
    )
    expect(res.status).toBe(200)
  })

  it('lets an editor edit and refuses a viewer the same write', async () => {
    const edit = await route.PATCH(
      asAlice(`/api/reading/${sourceInA}`, 'PATCH', { priority: 40 }),
      { params: Promise.resolve({ id: String(sourceInA) }) },
    )
    expect(edit.status).toBe(200)

    // Same workspace, same source, lower role: the seat admits bob and the role stops the write.
    const viewerRead = await route.GET(as(BOB_TOKEN, `/api/reading/${sourceInA}`), {
      params: Promise.resolve({ id: String(sourceInA) }),
    })
    expect(viewerRead.status).toBe(200)
    const viewerWrite = await route.PATCH(
      as(BOB_TOKEN, `/api/reading/${sourceInA}`, 'PATCH', { priority: 30 }),
      { params: Promise.resolve({ id: String(sourceInA) }) },
    )
    expect(viewerWrite.status).toBe(403)
    expect(((await viewerWrite.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
