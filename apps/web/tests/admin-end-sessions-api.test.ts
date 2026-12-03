/**
 * Ending a member's sessions from the console (DVC-003 rules 1, 3, 4 and 5), through the real
 * handler.
 *
 * What this proves at the route: an anonymous caller is refused and nothing is revoked; a caller
 * with no seat in the named workspace is refused and nothing is revoked; the owner's end reports
 * the count and the member's name; a member id from another workspace is not found here; and an
 * empty reason is rejected before anything is written.
 *
 * The authority rule itself - a member who is neither owner nor admin cannot end anyone's sessions
 * - is proved in `packages/db/tests/end-member-sessions.test.ts`, because this helper can only
 * mint an owner principal, and a member's session token cannot be forged here.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { userSessions } from '@learning-hub/db/schema'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-end-sessions-')), 'end.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`

let route: typeof import('@/server/handlers/workspaces/session-summary/end/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  route = await import('@/server/handlers/workspaces/session-summary/end/route')
})

let seq = 0
function makeWorkspace(seatOwner = true) {
  seq += 1
  const created = createWorkspace({
    name: `End sessions ${seq}`,
    slug: `end-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-end-${seq}`,
    creatorEmail: 'owner@end.com',
    creatorLanguage: 'en',
  })
  if (seatOwner) {
    getDb()
      .update(workspaceMembers)
      .set({ actorId: asOwner.actorId })
      .where(eq(workspaceMembers.workspaceId, created.workspaceId))
      .run()
  }
  return created.workspaceId as string
}

/** A second member of the workspace, with its own actor, so there is someone to end. */
function addMember(workspaceId: string, memberId: string, actorId: string) {
  getDb()
    .insert(workspaceMembers)
    .values({
      id: memberId,
      workspaceId,
      email: `${memberId}@example.test`,
      displayName: `Member ${memberId}`,
      role: 'member',
      state: 'active',
      actorId,
    })
    .run()
}

function startSession(id: string, actorId: string, revokedAt: string | null = null) {
  getDb()
    .insert(userSessions)
    .values({
      id,
      actorId,
      kind: 'browser',
      deviceLabel: 'Firefox on Linux',
      region: 'Cairo, EG',
      createdAt: '2026-06-01T08:00:00.000Z',
      lastSeenAt: '2026-06-01T09:00:00.000Z',
      absoluteExpiresAt: '2026-07-01T08:00:00.000Z',
      persistent: false,
      revokedAt,
      revokedReason: null,
    })
    .run()
}

const liveSessions = (actorId: string) =>
  (getDb().select().from(userSessions).all() as { actorId: string; revokedAt: string | null }[]).filter(
    (s) => s.actorId === actorId && !s.revokedAt,
  )

const post = (req: Request, workspaceId: string, body: unknown) =>
  route.POST(
    new Request(url(`/api/workspaces/session-summary/end?workspaceId=${workspaceId}`), {
      method: 'POST',
      headers: req.headers,
      body: JSON.stringify(body),
    }),
  )

describe('ending a member\'s sessions', () => {
  it('refuses an anonymous caller and revokes nothing', async () => {
    const workspaceId = makeWorkspace()
    addMember(workspaceId, 'ea1', 'actor-ea1')
    startSession('es1', 'actor-ea1')
    const res = await post(
      new Request(url('/x')),
      workspaceId,
      { memberId: 'ea1', reason: 'test' },
    )
    expect([401, 403]).toContain(res.status)
    expect(liveSessions('actor-ea1')).toHaveLength(1)
  })

  it('refuses a caller with no seat in that workspace', async () => {
    const workspaceId = makeWorkspace(false)
    addMember(workspaceId, 'eb1', 'actor-eb1')
    startSession('es2', 'actor-eb1')
    const res = await post(
      asOwner.request(url('/x'), { method: 'POST' }),
      workspaceId,
      { memberId: 'eb1', reason: 'test' },
    )
    expect([403, 404]).toContain(res.status)
    expect(liveSessions('actor-eb1')).toHaveLength(1)
  })

  it('ends the member\'s sessions and answers with the count and the name', async () => {
    const workspaceId = makeWorkspace()
    addMember(workspaceId, 'ec1', 'actor-ec1')
    startSession('es3', 'actor-ec1')
    startSession('es4', 'actor-ec1')
    startSession('es5', 'actor-ec1', '2026-06-01T10:00:00.000Z')
    const res = await post(
      asOwner.request(url('/x'), { method: 'POST' }),
      workspaceId,
      { memberId: 'ec1', reason: 'Lost laptop' },
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { memberId: string; displayName: string; endedCount: number }
    expect(body).toEqual({ memberId: 'ec1', displayName: 'Member ec1', endedCount: 2 })
    expect(liveSessions('actor-ec1')).toHaveLength(0)
  })

  it('does not find a member of another workspace', async () => {
    const mine = makeWorkspace()
    const other = makeWorkspace()
    addMember(other, 'ed1', 'actor-ed1')
    startSession('es6', 'actor-ed1')
    const res = await post(
      asOwner.request(url('/x'), { method: 'POST' }),
      mine,
      { memberId: 'ed1', reason: 'test' },
    )
    expect(res.status).toBe(404)
    expect(liveSessions('actor-ed1')).toHaveLength(1)
  })

  it('rejects an empty reason before anything is written', async () => {
    const workspaceId = makeWorkspace()
    addMember(workspaceId, 'ee1', 'actor-ee1')
    startSession('es7', 'actor-ee1')
    const res = await post(
      asOwner.request(url('/x'), { method: 'POST' }),
      workspaceId,
      { memberId: 'ee1', reason: '   ' },
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(liveSessions('actor-ee1')).toHaveLength(1)
  })
})
