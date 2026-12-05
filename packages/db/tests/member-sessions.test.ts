/**
 * Sessions issued to a member, and what stops one outliving the seat (spec 11 PRM-002 rule 5,
 * PRM-007).
 *
 * The actor comes from the member row, never from the caller; a seat that is missing, suspended or
 * carries no actor issues nothing; removal revokes the sessions it justified; and the seat check on
 * the route refuses a session whose seat is gone even if the revocation never ran.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  addPageWorkspaceMember,
  initDb,
  issueMemberSession,
  pageWorkspaces,
  removePageWorkspaceMember,
  revokeMemberSessions,
  setDb,
  userSessions,
  workspaceMembers,
  workspaces,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-member-sessions'
const PAGE_WS = 'ws-page-member-sessions'
const MEMBER_ID = 'member-1'
const ACTOR = 'actor-member-1'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-member-sessions-')), 'm.db') })
  setDb(db)
  db.insert(workspaces)
    .values({
      id: WS,
      name: 'Team',
      slug: 'team',
      createdBy: 'owner-1',
      createdWith: {},
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    .run()
  db.insert(pageWorkspaces).values({ id: PAGE_WS, name: 'Pages', createdAt: 1 }).run()
  db.insert(workspaceMembers)
    .values({
      id: MEMBER_ID,
      workspaceId: WS,
      email: 'member@example.test',
      displayName: 'Member',
      role: 'editor',
      state: 'active',
      actorId: ACTOR,
    })
    .run()
})

describe('issuing a member session', () => {
  it('issues a session for the actor on the member row, bound to that workspace', () => {
    const issued = issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db })
    expect(issued.actorId).toBe(ACTOR)
    expect(issued.workspaceId).toBe(WS)
    expect(issued.token.length).toBeGreaterThan(20)
    const row = db
      .select()
      .from(userSessions)
      .all()
      .find((session) => session.id === issued.sessionId)
    expect(row?.actorId).toBe(ACTOR)
    expect(row?.workspaceId).toBe(WS)
  })

  it('issues nothing for a member with no actor, so a seat is never a session by itself', () => {
    db.insert(workspaceMembers)
      .values({
        id: 'member-no-actor',
        workspaceId: WS,
        email: 'noactor@example.test',
        displayName: 'No Actor',
        role: 'viewer',
        state: 'active',
        actorId: null,
      })
      .run()
    expect(() =>
      issueMemberSession({ workspaceId: WS, memberId: 'member-no-actor' }, { db }),
    ).toThrow('No active seat with an actor in this workspace for that member')
  })

  it('refuses a seat whose end date has arrived, even before the lapse sweep runs', () => {
    // Issued while the seat is live, so the refusal below is about the day passing and not about a
    // member that never had access - a test that dates the member first can only pass.
    expect(issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db }).actorId).toBe(ACTOR)
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
    db.update(workspaceMembers)
      .set({ endsAt: day(1) })
      .where(eq(workspaceMembers.id, MEMBER_ID))
      .run()
    // A date still ahead is a live seat.
    expect(issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db }).actorId).toBe(ACTOR)
    // The day arrives: the seat is a removed seat, whether or not anything swept it.
    db.update(workspaceMembers)
      .set({ endsAt: day(-1) })
      .where(eq(workspaceMembers.id, MEMBER_ID))
      .run()
    expect(() => issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db })).toThrow(
      'No active seat with an actor in this workspace for that member',
    )
    // A new invite is fresh access (rule 5), so the old date does not follow the person back in.
    db.update(workspaceMembers)
      .set({ endsAt: null })
      .where(eq(workspaceMembers.id, MEMBER_ID))
      .run()
    expect(issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db }).actorId).toBe(ACTOR)
  })

  it('issues nothing for a member of another workspace', () => {
    expect(() => issueMemberSession({ workspaceId: PAGE_WS, memberId: MEMBER_ID }, { db })).toThrow(
      'No active seat with an actor in this workspace for that member',
    )
  })

  it('issues a page-workspace session from the membership row', () => {
    addPageWorkspaceMember({ workspaceId: PAGE_WS, principalId: ACTOR, role: 'viewer' }, { db })
    const issued = issueMemberSession({ workspaceId: PAGE_WS, principalId: ACTOR }, { db })
    expect(issued.actorId).toBe(ACTOR)
    expect(issued.workspaceId).toBe(PAGE_WS)
  })
})

describe('revoking what the seat justified', () => {
  it('revokes every live session this actor holds for that workspace', () => {
    const first = issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db })
    const second = issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db })
    expect(
      revokeMemberSessions({ workspaceId: WS, actorId: ACTOR }, { db }),
    ).toBeGreaterThanOrEqual(2)
    const rows = db
      .select()
      .from(userSessions)
      .all()
      .filter((session) => session.id === first.sessionId || session.id === second.sessionId)
    expect(rows.every((session) => session.revokedAt !== null)).toBe(true)
  })

  it('revokes when the page-workspace seat is removed, and leaves other workspaces alone', () => {
    const pageSession = issueMemberSession({ workspaceId: PAGE_WS, principalId: ACTOR }, { db })
    const teamSession = issueMemberSession({ workspaceId: WS, memberId: MEMBER_ID }, { db })
    expect(removePageWorkspaceMember({ workspaceId: PAGE_WS, principalId: ACTOR }, { db })).toBe(
      true,
    )
    const rows = db.select().from(userSessions).all()
    expect(rows.find((session) => session.id === pageSession.sessionId)?.revokedAt).not.toBeNull()
    expect(rows.find((session) => session.id === teamSession.sessionId)?.revokedAt).toBeNull()
  })
})
