/**
 * Invite reads and guards (L5d, spec 11 PRM-021, 022, 024, 025, 029):
 * the rate counters count attempts in the database, the seat guard holds
 * seats for live pending invites at create AND at acceptance, the list
 * splits live from expired, the extension runs once, and the link view
 * resolves the four states without leaking content.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { INVITE_RATE_PER_PRINCIPAL_PER_HOUR } from '@learning-hub/core/workspace'
import {
  NoSeatError,
  RateLimitedError,
  acceptInvite,
  createInvite,
  createWorkspace,
  extendInvite,
  getInviteLinkView,
  initDb,
  listWorkspaceInvites,
  revokeInvite,
  workspaceMembers,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-01-10T12:00:00.000Z'

function setup(opts: { raiseSeatLimit?: boolean } = {}) {
  const raise = opts.raiseSeatLimit ?? true
  const created = createWorkspace(
    {
      name: 'Team',
      slug: `team-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@team.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  // The workspace's `member_limit` is 5 on the free plan (PRM-106), and the UI reads it ("5 of 5").
  // Most tests here are about rate counting and creating many invites, not about seats, so this
  // workspace's limit is raised to keep a 1000-seat workspace out of the picture of "normal". The
  // seat limit itself is tested on its own below ('seat limit'), against the real default of 5.
  if (raise) {
    db.update(workspaces)
      .set({ memberLimit: 1000, guestLimit: 1000 })
      .where(eq(workspaces.id, created.workspaceId))
      .run()
  }
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  return { created, owner }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-invites-')), 'inv.db') })
})

describe('seat limit (PRM-029, PRM-106)', () => {
  it('refuses the invite that would overfill the workspace, at the default cap of 5', () => {
    const { created, owner } = setup({ raiseSeatLimit: false })
    const cap = db
      .select({ limit: workspaces.memberLimit })
      .from(workspaces)
      .where(eq(workspaces.id, created.workspaceId))
      .get()!.limit
    expect(cap).toBe(5)
    const invite = (email: string) =>
      createInvite(
        { workspaceId: created.workspaceId, actorId: owner.id, email, role: 'viewer' },
        { db, now: NOW, seatLimit: cap },
      )
    // The owner holds one seat, so four pending invites fill the five.
    for (let i = 0; i < cap - 1; i++) invite(`seat${i}@x.com`)
    expect(() => invite('sixth@x.com')).toThrow(NoSeatError)
  })
})

describe('rate counters (PRM-025)', () => {
  it('counts attempts in the database and refuses over the principal hour', () => {
    const { created, owner } = setup()
    for (let i = 0; i < INVITE_RATE_PER_PRINCIPAL_PER_HOUR; i++) {
      createInvite(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          email: `p${i}@x.com`,
          role: 'viewer',
        },
        { db, now: NOW },
      )
    }
    // The next attempt throws the rate error, and the refusal itself counted.
    try {
      createInvite(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          email: 'over@x.com',
          role: 'viewer',
        },
        { db, now: NOW },
      )
      expect.unreachable()
    } catch (err) {
      expect(err).toBeInstanceOf(RateLimitedError)
      expect((err as RateLimitedError).retryAfterSeconds).toBeGreaterThan(0)
    }
    // An hour later the same principal creates again: the window moved.
    const later = new Date(Date.parse(NOW) + 61 * 60 * 1000).toISOString()
    expect(() =>
      createInvite(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          email: 'over@x.com',
          role: 'viewer',
        },
        { db, now: later },
      ),
    ).not.toThrow()
  })
})

describe('seat guard (PRM-029 rules 1, 3, 5 and 6)', () => {
  it('counts a pending invite against the limit and frees it on revoke (rule 6)', () => {
    const { created, owner } = setup()
    // One seat: the owner fills it, so even the first invite cannot be held.
    expect(() =>
      createInvite(
        { workspaceId: created.workspaceId, actorId: owner.id, email: 'a@x.com', role: 'viewer' },
        { db, now: NOW, seatLimit: 1 },
      ),
    ).toThrow(NoSeatError)
    // Two pending invites hold seats two and three; the first acceptance
    // takes one, and the second acceptance after a downgrade to two seats
    // fails no_seat (PRM-029 rules 4 and 5).
    const second = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'b@x.com', role: 'viewer' },
      { db, now: NOW, seatLimit: 3 },
    )
    const third = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'c@x.com', role: 'viewer' },
      { db, now: NOW, seatLimit: 3 },
    )
    acceptInvite(
      { token: second.token, signedInEmail: 'b@x.com', acceptedBy: 'b@x.com' },
      { db, now: NOW, seatLimit: 3 },
    )
    expect(() =>
      acceptInvite(
        { token: third.token, signedInEmail: 'c@x.com', acceptedBy: 'c@x.com' },
        { db, now: NOW, seatLimit: 2 },
      ),
    ).toThrow(NoSeatError)
    // Revoking frees the held seat, so a fresh invite fits again (rule 3).
    revokeInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, inviteId: third.inviteId },
      { db, now: NOW },
    )
    expect(() =>
      createInvite(
        { workspaceId: created.workspaceId, actorId: owner.id, email: 'e@x.com', role: 'viewer' },
        { db, now: NOW, seatLimit: 3 },
      ),
    ).not.toThrow()
  })
})

describe('list, extend and link view (PRM-021, 022, 024)', () => {
  it('lists live rows before expired ones and marks joined addresses', () => {
    const { created, owner } = setup()
    const live = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'live@x.com', role: 'viewer' },
      { db, now: NOW },
    )
    const joined = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'j@x.com', role: 'viewer' },
      { db, now: NOW },
    )
    acceptInvite(
      { token: joined.token, signedInEmail: 'j@x.com', acceptedBy: 'j@x.com' },
      { db, now: NOW },
    )
    const view = listWorkspaceInvites(
      { workspaceId: created.workspaceId, viewerId: owner.id },
      { db, now: NOW },
    )
    expect(view.pending.map((r) => r.id)).toContain(live.inviteId)
    expect(view.pending.find((r) => r.id === joined.inviteId)?.joined).toBe(true)
    expect(JSON.stringify(view)).not.toContain('tokenHash')
    expect(view.expired).toEqual([])
  })

  it('extends once and the link view resolves the four states', () => {
    const { created, owner } = setup()
    const inv = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'v@x.com', role: 'editor' },
      { db, now: NOW },
    )
    const extended = extendInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, inviteId: inv.inviteId },
      { db, now: NOW },
    )
    expect(Date.parse(extended.expiresAt)).toBeGreaterThan(Date.parse(inv.expiresAt))
    expect(() =>
      extendInvite(
        { workspaceId: created.workspaceId, actorId: owner.id, inviteId: inv.inviteId },
        { db, now: NOW },
      ),
    ).toThrow(/already extended/)

    const acceptable = getInviteLinkView({ token: inv.token }, { db, now: NOW })
    expect(acceptable).toMatchObject({ state: 'acceptable', role: 'editor', workspaceName: 'Team' })
    expect(getInviteLinkView({ token: 'lhi.nope' }, { db, now: NOW })).toBeNull()
    expect(getInviteLinkView({ token: 'garbage' }, { db, now: NOW })).toBeNull()

    revokeInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, inviteId: inv.inviteId },
      { db, now: NOW },
    )
    // The revoked link still resolves, to the revoked state (PRM-021 rule 3).
    expect(getInviteLinkView({ token: inv.token }, { db, now: NOW })?.state).toBe('revoked')
  })
})

/** A second person in the workspace, so an invite can be attempted by a role other than the owner. */
function addMember(workspaceId: string, role: string) {
  const id = `m-${Math.random().toString(36).slice(2, 10)}`
  db.insert(workspaceMembers)
    .values({
      id,
      actorId: `u-${Math.random().toString(36).slice(2, 10)}`,
      workspaceId,
      email: `${role}-${Math.random().toString(36).slice(2, 8)}@team.com`,
      displayName: role,
      role,
      state: 'active',
      joinedAt: NOW,
      updatedAt: Date.now(),
    })
    .run()
  return { id }
}

/**
 * PRM-107 through the invite path (#3937). An invite carries a role and acceptance writes it onto
 * the membership, so an invite is a grant: the ceiling has to hold here too, or an admin mints an
 * invite at owner and the acceptance path hands over the workspace.
 */
describe('the grant ceiling applies to invites', () => {
  it('refuses an invite at a role above the actor and allows one at or below it', () => {
    const { created } = setup()
    const admin = addMember(created.workspaceId, 'admin')
    // The admin holds members.invite, so the capability check passes. The invite at owner is refused
    // here twice over: decideInviteCreate already refuses an owner invite, and the ceiling refuses
    // an owner grant at all - which is the guard that survives if a role is ever added above admin.
    expect(() =>
      createInvite(
        { workspaceId: created.workspaceId, actorId: admin.id, email: 'o@team.com', role: 'owner' },
        { db, now: NOW },
      ),
    ).toThrow(/cannot be invited|ownership moves by transfer/)
    const atOwnRole = createInvite(
      { workspaceId: created.workspaceId, actorId: admin.id, email: 'a@team.com', role: 'admin' },
      { db, now: NOW },
    )
    expect(atOwnRole.inviteId).toBeTruthy()
    // Below the actor's role is allowed, which is the ordinary case.
    const below = createInvite(
      { workspaceId: created.workspaceId, actorId: admin.id, email: 'e@team.com', role: 'editor' },
      { db, now: NOW },
    )
    expect(below.inviteId).toBeTruthy()
    // An editor never reaches the ceiling: it holds no members.invite at all.
    const editor = addMember(created.workspaceId, 'editor')
    expect(() =>
      createInvite(
        {
          workspaceId: created.workspaceId,
          actorId: editor.id,
          email: 'x@team.com',
          role: 'editor',
        },
        { db, now: NOW },
      ),
    ).toThrow()
  })
})
