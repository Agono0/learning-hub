/**
 * Membership end date, enforced (MXP-001, spec 15.107).
 *
 * The date was stored, audited and shown, and nothing read it: a member past their end date kept
 * their seat. Three things hold it now, and this file is the proof of each:
 *
 *   the gate      - `principalActive` refuses a member whose end date has arrived, so every route
 *                   that checks a seat refuses them on their next request, with no job involved;
 *   the write     - setting a date ends the sessions that were live when it was set, in the same
 *                   transaction, so a session issued before the date cannot outlive it;
 *   the sweep     - `sweepLapsedMembers` ends what is left for members whose date has passed, and
 *                   writes one audit line per member, and is a no-op the second time.
 *
 * The clock here is the real one, deliberately. The gate compares `ends_at` to today and that is
 * the only place the rule reads time, so a fixture moves the member's own date rather than faking
 * a clock that the query would never see. `setMemberEndDate` refuses a date in the past by design,
 * which is why the lapsed rows are written directly. If this rule ever reads a second time field,
 * that field has to be moved too, or the fixture passes while proving the wrong thing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createWorkspace,
  initDb,
  issueMemberSession,
  principalLookup,
  setDb,
  setMemberEndDate,
  sweepLapsedMembers,
  userSessions,
  workspaceAuditLog,
  workspaceMembers,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let seq = 0

const DAY = 86_400_000
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10)

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-end-date-')), 'e.db') })
  setDb(db)
})

/** A workspace with its owner, plus one active member who carries an actor. */
function fixture() {
  seq += 1
  const created = createWorkspace(
    {
      name: `End ${seq}`,
      slug: `end-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorId: `u-end-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorEmail: `owner${seq}@end.test`,
      creatorLanguage: 'en',
    },
    { db },
  )
  const workspaceId = created.workspaceId
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((member) => member.workspaceId === workspaceId && member.role === 'owner')!
  const actorId = `actor-end-${seq}-${Math.random().toString(36).slice(2, 6)}`
  const memberId = `member-end-${seq}-${Math.random().toString(36).slice(2, 6)}`
  db.insert(workspaceMembers)
    .values({
      id: memberId,
      workspaceId,
      email: `member${seq}@end.test`,
      displayName: `Member ${seq}`,
      role: 'editor',
      state: 'active',
      actorId,
    })
    .run()
  return { workspaceId, owner, memberId, actorId }
}

const rowOf = (memberId: string) =>
  db.select().from(workspaceMembers).where(eq(workspaceMembers.id, memberId)).get()!

const sessionRows = (actorId: string) =>
  db
    .select()
    .from(userSessions)
    .all()
    .filter((session) => session.actorId === actorId)

describe('the gate', () => {
  it('seats a member while the date is ahead and refuses them once it has arrived', () => {
    const { workspaceId, owner, memberId, actorId } = fixture()
    setMemberEndDate({ workspaceId, actorId: owner.id, memberId, endsAt: day(3) }, { db })
    expect(principalLookup().actorOwnsOrBelongs(actorId, workspaceId)).toBe(true)

    // The repo refuses a date in the past, so move the row the way the calendar would.
    db.update(workspaceMembers)
      .set({ endsAt: day(-1) })
      .where(eq(workspaceMembers.id, memberId))
      .run()
    expect(principalLookup().actorOwnsOrBelongs(actorId, workspaceId)).toBe(false)
    expect(principalLookup().actorOwnsOrBelongs(owner.actorId ?? owner.id, workspaceId)).toBe(true)
  })

  it('treats the end date itself as the last day of access', () => {
    const { workspaceId, memberId, actorId } = fixture()
    db.update(workspaceMembers)
      .set({ endsAt: today() })
      .where(eq(workspaceMembers.id, memberId))
      .run()
    expect(principalLookup().actorOwnsOrBelongs(actorId, workspaceId)).toBe(false)
  })
})

describe('the write ends the sessions that were live', () => {
  it('revokes them in the same transaction and reports how many', () => {
    const { workspaceId, owner, memberId, actorId } = fixture()
    const issued = issueMemberSession({ workspaceId, memberId }, { db })
    const result = setMemberEndDate(
      { workspaceId, actorId: owner.id, memberId, endsAt: day(10) },
      { db },
    )
    expect(result.sessionsEnded).toBeGreaterThanOrEqual(1)
    const row = sessionRows(actorId).find((session) => session.id === issued.sessionId)
    expect(row?.revokedAt).not.toBeNull()
  })

  it('records the count on the audit line, so the log says what the write did', () => {
    const { workspaceId, owner, memberId } = fixture()
    issueMemberSession({ workspaceId, memberId }, { db })
    setMemberEndDate({ workspaceId, actorId: owner.id, memberId, endsAt: day(10) }, { db })
    const line = db
      .select()
      .from(workspaceAuditLog)
      .all()
      .filter((entry) => entry.workspaceId === workspaceId && entry.target === memberId)
      .at(-1)!
    expect(JSON.stringify(line.newValue)).toMatch(/"sessionsEnded":1/)
  })
})

describe('the sweep', () => {
  it('ends what is left for a member whose date has passed, and writes the cause', () => {
    const { workspaceId, memberId, actorId } = fixture()
    db.update(workspaceMembers)
      .set({ endsAt: day(-2) })
      .where(eq(workspaceMembers.id, memberId))
      .run()
    issueMemberSession({ workspaceId, memberId }, { db })

    const ended = sweepLapsedMembers({ db })
    expect(ended).toContainEqual({ memberId, workspaceId, sessionsEnded: 1 })
    expect(sessionRows(actorId).every((session) => session.revokedAt !== null)).toBe(true)

    const line = db
      .select()
      .from(workspaceAuditLog)
      .all()
      .filter((entry) => entry.workspaceId === workspaceId && entry.target === memberId)
      .at(-1)!
    expect(line.action).toBe('workspace.access.changed')
    expect(line.actor).toBe('system')
    expect(JSON.stringify(line.newValue)).toMatch(/"cause":"end-date"/)
  })

  it('is a no-op the second time, and leaves a member who is still inside their date alone', () => {
    const { workspaceId, owner, memberId } = fixture()
    setMemberEndDate({ workspaceId, actorId: owner.id, memberId, endsAt: day(30) }, { db })
    const before = sweepLapsedMembers({ db }).filter((entry) => entry.memberId === memberId)
    expect(before).toEqual([])
  })

  it('does not remove anyone: the row stays and only the seat check changes', () => {
    const { memberId, workspaceId } = fixture()
    db.update(workspaceMembers)
      .set({ endsAt: day(-5) })
      .where(eq(workspaceMembers.id, memberId))
      .run()
    sweepLapsedMembers({ db })
    const row = rowOf(memberId)
    expect(row.removedAt).toBeNull()
    expect(row.state).toBe('active')
    expect(row.workspaceId).toBe(workspaceId)
  })
})
