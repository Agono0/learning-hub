/** Deactivating and reactivating a member against a real temp database (spec 15.55). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createInvite,
  deactivateMember,
  getSession,
  initDb,
  listMembers,
  reactivateMember,
  startSession,
  type LearningHubDB,
} from '../src/index'
import { workspaceAuditLog, workspaceMembers, workspaces } from '../src/schema'

let db: LearningHubDB
const T0 = '2026-06-01T10:00:00.000Z'
const T1 = '2026-06-02T10:00:00.000Z'

function member(id: string, role: string, email = `${id}@x.test`) {
  db.insert(workspaceMembers)
    .values({ id, workspaceId: 'w1', email, displayName: id, role, state: 'active', joinedAt: T0 })
    .run()
}
const row = (id: string) =>
  db.select().from(workspaceMembers).where(eq(workspaceMembers.id, id)).get()!

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-deact-')), 'd.db') })
  db.insert(workspaces)
    .values({ id: 'w1', name: 'Design', slug: 'design', createdBy: 'own', createdWith: {} })
    .run()
  member('own', 'owner')
  member('adm', 'admin')
  member('ed', 'editor')
})

describe('deactivateMember', () => {
  it('stops access, ends sessions in this workspace only, keeps the record, and audits', () => {
    startSession(
      { id: 's-in', actorId: 'ed', kind: 'browser', deviceLabel: 'x', workspaceId: 'w1' },
      { db, now: T0 },
    )
    startSession(
      { id: 's-other', actorId: 'ed', kind: 'browser', deviceLabel: 'x', workspaceId: 'w2' },
      { db, now: T0 },
    )
    const before = row('ed')
    const out = deactivateMember(
      { workspaceId: 'w1', actorId: 'own', memberId: 'ed', reason: 'on leave' },
      { db, now: T1 },
    )
    expect(out.sessionsRevoked).toBe(1)
    const after = row('ed')
    expect(after.state).toBe('suspended')
    expect(after.deactivatedAt).toBe(T1)
    expect(after.deactivatedBy).toBe('own')
    expect(after.deactivationReason).toBe('on leave')
    // Nothing else about the member moved: role, email, name, join date and no removal.
    expect({
      role: after.role,
      email: after.email,
      name: after.displayName,
      joined: after.joinedAt,
      removed: after.removedAt,
    }).toEqual({
      role: before.role,
      email: before.email,
      name: before.displayName,
      joined: before.joinedAt,
      removed: null,
    })
    expect(getSession('s-in', { db })!.revokedReason).toBe('membership_deactivated')
    expect(getSession('s-in', { db })!.revokedNote).toBe('Design')
    expect(getSession('s-other', { db })!.revokedAt).toBeNull()
    const entry = db
      .select()
      .from(workspaceAuditLog)
      .where(
        and(eq(workspaceAuditLog.action, 'member.deactivated'), eq(workspaceAuditLog.target, 'ed')),
      )
      .get()!
    expect(entry.actor).toBe('own')
    expect(entry.at).toBe(T1)
  })

  it('still counts the seat while deactivated and the list shows the state', () => {
    const e = listMembers('w1', { db }).find((m) => m.id === 'ed')!
    expect(e.state).toBe('suspended')
    expect(e.countsAsSeat).toBe(true)
    expect(e.deactivatedAt).toBe(T1)
  })

  it('refuses a non-owner, a repeat and an invite to that address', () => {
    expect(() =>
      deactivateMember({ workspaceId: 'w1', actorId: 'adm', memberId: 'ed' }, { db }),
    ).toThrow(/only an owner/)
    expect(() =>
      deactivateMember({ workspaceId: 'w1', actorId: 'own', memberId: 'ed' }, { db }),
    ).toThrow(/already deactivated/)
    expect(() =>
      createInvite(
        { workspaceId: 'w1', actorId: 'own', email: 'ed@x.test', role: 'editor' },
        { db, now: T1 },
      ),
    ).toThrow(/reactivate/)
  })
})

describe('reactivateMember', () => {
  it('restores the member exactly and audits it', () => {
    reactivateMember(
      { workspaceId: 'w1', actorId: 'own', memberId: 'ed' },
      { db, now: '2026-06-03T10:00:00.000Z' },
    )
    const r = row('ed')
    expect(r.state).toBe('active')
    expect(r.role).toBe('editor')
    expect(r.deactivatedAt).toBeNull()
    expect(r.deactivatedBy).toBeNull()
    expect(r.deactivationReason).toBeNull()
    const actions = db
      .select({ a: workspaceAuditLog.action })
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.target, 'ed'))
      .all()
      .map((x) => x.a)
    expect(actions).toEqual(expect.arrayContaining(['member.deactivated', 'member.reactivated']))
  })

  it('refuses a member who is not deactivated', () => {
    expect(() =>
      reactivateMember({ workspaceId: 'w1', actorId: 'own', memberId: 'ed' }, { db }),
    ).toThrow(/not deactivated/)
  })
})
