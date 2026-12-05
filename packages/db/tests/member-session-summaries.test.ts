/**
 * Per-member session counts for the admin console (DVC-003 rule 2).
 *
 * Two things are being proved here, and they are the two that go wrong quietly: a workspace id
 * argument decides the rows, so one workspace's console cannot read another's counts; and the
 * payload carries counts and times only, so no actor id, place or device can leak through it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { memberSessionSummaries } from '../src/repos/auth-sessions'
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
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'mss-')), 'db.sqlite') })
  setDb(db)
  db.insert(workspaces)
    .values([workspace('w1'), workspace('w2')])
    .run()
  db.insert(workspaceMembers)
    .values([
      member('m1', 'w1', 'actor-1'),
      member('m2', 'w1', 'actor-2'),
      member('m3', 'w2', 'actor-3'),
      member('m4', 'w1', 'actor-4', { removedAt: '2026-06-01T00:00:00.000Z' }),
    ])
    .run()
  db.insert(userSessions)
    .values([
      session('s1', 'actor-1'),
      session('s2', 'actor-1', { lastSeenAt: '2026-06-01T11:00:00.000Z' }),
      session('s3', 'actor-1', { revokedAt: '2026-06-01T10:00:00.000Z' }),
      session('s4', 'actor-2'),
      session('s5', 'actor-3', { lastSeenAt: '2026-06-01T12:00:00.000Z' }),
      session('s6', 'actor-4'),
    ])
    .run()
})

describe('member session summaries', () => {
  it('counts only the live members of the workspace it is given', () => {
    const rows = memberSessionSummaries('w1', { db })
    expect(rows.map((r) => r.memberId)).toEqual(['m1', 'm2'])
    expect(rows.map((r) => r.activeCount)).toEqual([2, 1])
  })

  it("never reads another workspace's counts, even when a caller asks for it", () => {
    expect(memberSessionSummaries('w2', { db }).map((r) => r.memberId)).toEqual(['m3'])
    expect(memberSessionSummaries('w1', { db }).map((r) => r.memberId)).not.toContain('m3')
    expect(memberSessionSummaries('nope', { db })).toEqual([])
  })

  it('counts active sessions only and reports the latest activity among them', () => {
    const [first] = memberSessionSummaries('w1', { db })
    expect(first.activeCount).toBe(2)
    expect(first.lastActiveAt).toBe('2026-06-01T11:00:00.000Z')
  })

  it('carries no actor id, no place and no device in the payload', () => {
    const rows = memberSessionSummaries('w1', { db })
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual([
        'activeCount',
        'displayName',
        'lastActiveAt',
        'memberId',
        'role',
      ])
    }
    const payload = JSON.stringify(rows)
    expect(payload).not.toContain('actor-1')
    expect(payload).not.toContain('Cairo')
    expect(payload).not.toContain('Firefox')
  })
})
