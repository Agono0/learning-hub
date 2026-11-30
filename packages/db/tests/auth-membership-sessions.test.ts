/**
 * A removal under the sessions (PRM-355): the person's sessions in that workspace end with the
 * workspace name stored for the sign-out line, sessions bound to another workspace stay usable, and
 * a downgrade changes nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  applyMembershipChangeToSessions,
  getSession,
  initDb,
  listUserSessions,
  startSession,
  workspaceLabel,
  type LearningHubDB,
} from '../src/index'
import { getDb } from '../src/index'
import { workspaces } from '../src/schema'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-member-sessions-')), 's.db') })
  getDb()
    .insert(workspaces)
    .values({
      id: 'w1',
      name: 'Design',
      slug: 'design',
      createdBy: 'u1',
      createdWith: {},
    })
    .run()
})

const start = (id: string, over: { actorId?: string; workspaceId?: string | null } = {}) =>
  startSession(
    {
      id,
      actorId: over.actorId ?? 'u1',
      kind: 'browser',
      deviceLabel: 'Chrome on Windows',
      workspaceId: over.workspaceId ?? 'w1',
    },
    { db, now: NOW },
  )

describe('removal', () => {
  it('ends the sessions in that workspace and stores the workspace name', () => {
    start('m1')
    start('m2')
    const result = applyMembershipChangeToSessions(
      { actorId: 'u1', workspaceId: 'w1', workspaceName: 'Design', change: 'removal' },
      { db, now: NOW },
    )
    expect(result.revoked.sort()).toEqual(['m1', 'm2'])
    expect(result.noticeKey).toBe('sessions.revoked.membership')
    const row = getSession('m1', { db })!
    expect(row.revokedReason).toBe('membership_removed')
    expect(row.revokedNote).toBe('Design')
  })

  it('leaves a session bound to another workspace usable', () => {
    start('o1', { actorId: 'u2', workspaceId: 'w2' })
    start('o2', { actorId: 'u2', workspaceId: 'w1' })
    const result = applyMembershipChangeToSessions(
      { actorId: 'u2', workspaceId: 'w1', workspaceName: 'Design', change: 'removal' },
      { db, now: NOW },
    )
    expect(result.revoked).toEqual(['o2'])
    expect(getSession('o1', { db })!.revokedAt).toBeNull()
    expect(getSession('o2', { db })!.revokedAt).toBe(NOW)
  })

  it('ends an unbound session, since it can act in the workspace', () => {
    start('p1', { actorId: 'u3', workspaceId: null })
    const result = applyMembershipChangeToSessions(
      { actorId: 'u3', workspaceId: 'w1', workspaceName: 'Design', change: 'removal' },
      { db, now: NOW },
    )
    expect(result.revoked).toEqual(['p1'])
  })

  it('leaves another person alone', () => {
    start('q1', { actorId: 'u4', workspaceId: 'w1' })
    const result = applyMembershipChangeToSessions(
      { actorId: 'u5', workspaceId: 'w1', workspaceName: 'Design', change: 'removal' },
      { db, now: NOW },
    )
    expect(result.revoked).toEqual([])
    expect(getSession('q1', { db })!.revokedAt).toBeNull()
  })
})

describe('the other changes', () => {
  it('changes nothing on a downgrade and keeps the session', () => {
    start('d1', { actorId: 'u6' })
    const result = applyMembershipChangeToSessions(
      { actorId: 'u6', workspaceId: 'w1', workspaceName: 'Design', change: 'downgrade' },
      { db, now: NOW },
    )
    expect(result).toEqual({ revoked: [], noticeKey: null })
    expect(getSession('d1', { db })!.revokedAt).toBeNull()
    expect(listUserSessions('u6', { db })).toHaveLength(1)
  })

  it('changes nothing on a promotion or an owner transfer', () => {
    for (const change of ['promotion', 'owner_transfer'] as const) {
      const result = applyMembershipChangeToSessions(
        { actorId: 'u6', workspaceId: 'w1', workspaceName: 'Design', change },
        { db, now: NOW },
      )
      expect(result.revoked).toEqual([])
    }
  })
})

describe('label', () => {
  it('reads the workspace name for the notice', () => {
    expect(workspaceLabel('w1', { db })).toBe('Design')
  })

  it('returns null when the workspace is gone, so the caller shows the id', () => {
    expect(workspaceLabel('nope', { db })).toBeNull()
  })
})
