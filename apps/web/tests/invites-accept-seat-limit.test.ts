/**
 * The seat an invite takes is checked again at acceptance, against the workspace's plan (#2758).
 *
 * `acceptInvite` has always enforced a seat limit it is handed, and the invite routes derive that
 * limit from the plan (PRM-029 rules 1 and 5). The accept route handed it nothing, and the
 * repository reads a missing limit as "no cap", so the second half of rule 5 - "the check runs
 * again at acceptance because a seat may have been taken in between" - could not fire from any
 * request. An invite created while the workspace had room outlived the room: a workspace that
 * moved to a plan whose seats are all taken still admitted the next acceptance, and the free
 * plan's one seat could be handed out twice.
 *
 * Both directions run through the real route with a real member session, which is the ordinary
 * way an invite link is used (`requirePrincipal({ allowMember: true })`):
 *
 *  - on a workspace whose plan caps seats and whose seats are all taken by the time the invite is
 *    used, the acceptance is refused with the invite guards' own answer (`no_seat`, 409), the
 *    token stays unused, and no member row is written;
 *  - on a workspace whose plan has no seat limit the same acceptance succeeds (201), so the
 *    refusal is the plan's number rather than a blanket refusal of invite links.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { ownerActorId } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-accept-seat-')), 'accept-seat.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`

type Db = typeof import('@learning-hub/db')
type AcceptRoute = typeof import('@/server/handlers/invites/accept/route')

let db: Db
let accept: AcceptRoute

let seq = 0

/** The stored plan inputs the seat-cap suite uses: 'paid' has no seat limit, 'free' has one. */
function setPlan(workspaceId: string, planId: 'free' | 'paid'): void {
  db.saveEntitlementInputs({
    workspaceId,
    planId,
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
}

/** A workspace created by its own founder row, then linked to the session's actor. */
function makeWorkspace(plan: 'free' | 'paid'): string {
  seq += 1
  const created = db.createWorkspace({
    name: `Acceptance ${seq}`,
    slug: `acceptance-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-founder-${seq}`,
    creatorEmail: `founder-${seq}@acceptance.test`,
    creatorLanguage: 'en',
  })
  const founder = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  db.getDb()
    .update(db.workspaceMembers)
    .set({ actorId: ownerActorId() })
    .where(eq(db.workspaceMembers.id, founder.id))
    .run()
  setPlan(created.workspaceId, plan)
  return created.workspaceId
}

/**
 * A live invite for `email`, written the way the invite route writes one. That route's own seat
 * guard is the other half of PRM-029 and is covered in `seat-cap-from-plan.test.ts`; what this
 * suite is about is the invite that already exists when the acceptance arrives.
 */
function liveInvite(workspaceId: string, email: string): { token: string; inviteId: string } {
  const owner = db.memberRowForActor(workspaceId, ownerActorId())!
  return db.createInvite({ workspaceId, actorId: owner.id, email, role: 'editor' })
}

/**
 * A signed-in account that is a member of some other workspace: the ordinary holder of an invite
 * link. That workspace is unrelated to the one under test, so its seat plays no part in the count.
 */
function inviteeCookie(): string {
  seq += 1
  const home = db.createWorkspace({
    name: `Invitee home ${seq}`,
    slug: `invitee-home-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `actor-invitee-${seq}`,
    creatorEmail: `invitee-${seq}@elsewhere.test`,
    creatorLanguage: 'en',
  })
  const seat = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === home.workspaceId)!
  const issued = db.issueMemberSession({ workspaceId: home.workspaceId, memberId: seat.id })
  return `lh_session=${encodeURIComponent(issued.token)}`
}

const acceptRequest = (cookie: string, token: string, signedInEmail: string) =>
  new Request(url('/api/invites/accept'), {
    method: 'POST',
    headers: {
      cookie,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ token, signedInEmail }),
  })

const seatCount = (workspaceId: string): number =>
  db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .filter((m) => m.workspaceId === workspaceId && m.removedAt == null).length

const inviteRow = (inviteId: string) =>
  db
    .getDb()
    .select()
    .from(db.workspaceInvites)
    .all()
    .find((i) => i.id === inviteId)!

beforeAll(async () => {
  db = await import('@learning-hub/db')
  accept = await import('@/server/handlers/invites/accept/route')
})

describe('accepting an invite after the seats are taken (PRM-029 rule 5)', () => {
  it('refuses the acceptance, leaves the token unused and writes no member row', async () => {
    const workspaceId = makeWorkspace('paid')
    const invite = liveInvite(workspaceId, 'late@acceptance.test')
    // The room the invite was created against goes away: the same workspace moves to the free
    // plan, whose one seat the founder already holds. The invite is still live and unexpired.
    setPlan(workspaceId, 'free')

    const res = await accept.POST(
      acceptRequest(inviteeCookie(), invite.token, 'late@acceptance.test'),
    )

    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'no_seat' })
    expect(seatCount(workspaceId)).toBe(1)
    const row = inviteRow(invite.inviteId)
    expect(row.acceptedAt).toBeNull()
    expect(row.acceptedBy).toBeNull()
  })

  it('accepts the same invite on a plan with no seat limit, so the cap is the plan’s number', async () => {
    const workspaceId = makeWorkspace('paid')
    const invite = liveInvite(workspaceId, 'welcome@acceptance.test')

    const res = await accept.POST(
      acceptRequest(inviteeCookie(), invite.token, 'welcome@acceptance.test'),
    )

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.workspaceId).toBe(workspaceId)
    expect(seatCount(workspaceId)).toBe(2)
    expect(inviteRow(invite.inviteId).acceptedAt).not.toBeNull()
  })
})
