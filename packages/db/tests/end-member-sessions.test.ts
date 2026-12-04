/**
 * Ending a member's sessions from the console (DVC-003 rules 1, 3, 4 and 5).
 *
 * The three that matter: a caller who is not an owner or an admin is refused and nothing is
 * revoked; a member id belonging to another workspace is unknown here, so the workspace argument
 * is what decides; and a successful end reports the count and the member, which is what the actor
 * reads back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { endMemberSessions } from '../src/repos/auth-sessions'
import { userSessions, workspaceMembers, workspaces } from '../src/schema'

let db: LearningHubDB

const workspace = (id: string) => ({
  id,
  name: `Workspace ${id}`,
  slug: `ws-${id}`,
  createdBy: 'a1',
  createdWith: {},
})

const member = (
  id: string,
  workspaceId: string,
  actorId: string,
  over: Record<string, unknown> = {},
) => ({
  id,
  workspaceId,
  email: `${id}@example.test`,
  displayName: `Member ${id}`,
  role: 'member',
  state: 'active' as const,
  actorId,
  ...over,
})

const session = (id: string, actorId: string, over: Record<string, unknown> = {}) => ({
  id,
  actorId,
  kind: 'browser' as const,
  deviceLabel: 'Firefox on Linux',
  region: 'Cairo, EG',
  createdAt: '2026-06-01T08:00:00.000Z',
  lastSeenAt: '2026-06-01T09:00:00.000Z',
  absoluteExpiresAt: '2026-07-01T08:00:00.000Z',
  persistent: false,
  revokedAt: null,
  revokedReason: null,
  ...over,
})

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ems-')), 'db.sqlite') })
  setDb(db)
  db.insert(workspaces)
    .values([workspace('w1'), workspace('w2')])
    .run()
  db.insert(workspaceMembers)
    .values([
      member('m1', 'w1', 'actor-1', { role: 'owner' }),
      member('m2', 'w1', 'actor-2'),
      member('m3', 'w1', 'actor-3', { role: 'admin' }),
      member('m4', 'w2', 'actor-4'),
      member('m5', 'w2', 'actor-5', { role: 'owner' }),
    ])
    .run()
  db.insert(userSessions)
    .values([
      session('s1', 'actor-2'),
      session('s2', 'actor-2'),
      session('s3', 'actor-2', { revokedAt: '2026-06-01T10:00:00.000Z' }),
      session('s4', 'actor-4'),
      session('s5', 'actor-1'),
    ])
    .run()
})

const live = (actorId: string) =>
  (db.select().from(userSessions).all() as { actorId: string; revokedAt: string | null }[]).filter(
    (s) => s.actorId === actorId && !s.revokedAt,
  ).length

describe('endMemberSessions', () => {
  it('refuses a caller who is not an owner or an admin, and revokes nothing', () => {
    const out = endMemberSessions({
      workspaceId: 'w1',
      adminActorId: 'actor-2',
      memberId: 'm1',
      reason: 'test',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.refusal).toBe('not_admin')
    expect(live('actor-1')).toBe(1)
  })

  it('treats a member of another workspace as unknown, so the workspace argument decides', () => {
    const out = endMemberSessions({
      workspaceId: 'w1',
      adminActorId: 'actor-1',
      memberId: 'm4',
      reason: 'test',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.refusal).toBe('unknown_member')
    expect(live('actor-4')).toBe(1)
  })

  it('ends the active sessions and reports the count and the member', () => {
    const out = endMemberSessions({
      workspaceId: 'w1',
      adminActorId: 'actor-1',
      memberId: 'm2',
      reason: 'Lost laptop',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out).toEqual({ ok: true, endedCount: 2, displayName: 'Member m2' })
    expect(live('actor-2')).toBe(0)
    const rows = db.select().from(userSessions).all() as {
      id: string
      revokedReason: string | null
    }[]
    expect(rows.find((r) => r.id === 's1')?.revokedReason).toBe('admin_ended')
    expect(rows.find((r) => r.id === 's3')?.revokedReason).toBeNull()
  })

  it('lets an admin end an owner\u2019s sessions, since only the last owner is protected', () => {
    db.insert(workspaceMembers)
      .values([member('m6', 'w1', 'actor-6', { role: 'owner' })])
      .run()
    const out = endMemberSessions({
      workspaceId: 'w1',
      adminActorId: 'actor-3',
      memberId: 'm1',
      reason: 'Offboarding',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.endedCount).toBe(1)
    expect(live('actor-1')).toBe(0)
  })

  it('refuses the last owner', () => {
    const out = endMemberSessions({
      workspaceId: 'w2',
      adminActorId: 'actor-5',
      memberId: 'm5',
      reason: 'test',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.refusal).toBe('last_owner')
  })

  it('refuses an empty reason', () => {
    const out = endMemberSessions({
      workspaceId: 'w1',
      adminActorId: 'actor-1',
      memberId: 'm2',
      reason: '   ',
      at: '2026-06-02T00:00:00.000Z',
      db,
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.refusal).toBe('reason_required')
    expect(live('actor-2')).toBe(2)
  })
})
