/**
 * The admin console's member-session counts (DVC-003 rule 2), through the real handler.
 *
 * What this proves: an anonymous caller is refused; an owner of the workspace sees one row per
 * live member with a count and a time; the count is made of active sessions only; and the payload
 * carries no actor id, no place and no device, so the console cannot show one even by accident.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { userSessions } from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-admin-sessions-')), 'sessions.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`

let route: typeof import('@/server/handlers/workspaces/session-summary/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  route = await import('@/server/handlers/workspaces/session-summary/route')
})

let seq = 0
function makeWorkspace() {
  seq += 1
  const created = createWorkspace({
    name: `Sessions ${seq}`,
    slug: `sessions-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-sessions-${seq}`,
    creatorEmail: 'owner@sessions.com',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: asOwner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  return created.workspaceId as string
}

function startSession(
  id: string,
  actorId: string,
  lastSeenAt: string,
  revokedAt: string | null = null,
) {
  getDb()
    .insert(userSessions)
    .values({
      id,
      actorId,
      kind: 'browser',
      deviceLabel: 'Firefox on Linux',
      region: 'Cairo, EG',
      createdAt: '2026-06-01T08:00:00.000Z',
      lastSeenAt,
      absoluteExpiresAt: '2026-07-01T08:00:00.000Z',
      persistent: false,
      revokedAt,
      revokedReason: null,
    })
    .run()
}

describe('admin console member sessions', () => {
  it('refuses an anonymous caller', async () => {
    const workspaceId = makeWorkspace()
    const res = await route.GET(
      new Request(url(`/api/workspaces/session-summary?workspaceId=${workspaceId}`)),
    )
    expect([401, 403]).toContain(res.status)
  })

  it('gives the owner one row per live member, counting active sessions only', async () => {
    const workspaceId = makeWorkspace()
    startSession('sx1', asOwner.actorId, '2026-06-01T09:00:00.000Z')
    startSession('sx2', asOwner.actorId, '2026-06-01T11:00:00.000Z')
    startSession('sx3', asOwner.actorId, '2026-06-01T12:00:00.000Z', '2026-06-01T12:30:00.000Z')
    const res = await route.GET(
      asOwner.request(url(`/api/workspaces/session-summary?workspaceId=${workspaceId}`)),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { members: Array<Record<string, unknown>> }
    expect(body.members).toHaveLength(1)
    // The owner already has a session from the pairing helper, so the expectation is the active
    // rows themselves rather than a number that would silently depend on the helper.
    const rows = getDb()
      .select()
      .from(userSessions)
      .where(eq(userSessions.actorId, asOwner.actorId))
      .all()
    const active = rows.filter((r) => !r.revokedAt)
    expect(body.members[0].activeCount).toBe(active.length)
    expect(active.map((r) => r.id)).toContain('sx1')
    expect(active.map((r) => r.id)).not.toContain('sx3')
    expect(body.members[0].lastActiveAt).toBe(
      active
        .map((r) => r.lastSeenAt)
        .sort()
        .at(-1),
    )
  })

  it('sends no actor id, place or device to the console', async () => {
    const workspaceId = makeWorkspace()
    startSession('sy1', asOwner.actorId, '2026-06-01T09:00:00.000Z')
    const res = await route.GET(
      asOwner.request(url(`/api/workspaces/session-summary?workspaceId=${workspaceId}`)),
    )
    const text = await res.text()
    expect(text).not.toContain(asOwner.actorId)
    expect(text).not.toContain('Cairo')
    expect(text).not.toContain('Firefox')
  })
})
