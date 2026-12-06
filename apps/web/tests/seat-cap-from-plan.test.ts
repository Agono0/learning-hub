/**
 * The seat cap is the workspace's plan, not a number in the request (PRM-029, INV-004 rules 4-5).
 *
 * Both routes used to read `seatLimit` out of the JSON body and hand it to the repository, which
 * enforces faithfully against whatever it is given: `null` means no cap at all and `999` means 999.
 * So a five-seat workspace could be filled to any size by the caller, and a request that simply left
 * the field out was unlimited. The plan's own limit was already available (`seatLimit(workspaceId,
 * now)` in `@/server/admin-console`, which the member-import route already used) and neither route
 * called it.
 *
 * These are the two directions that matter, for both entry points:
 *
 *  - a request that sends its own `seatLimit` gets the plan's cap anyway, so the field cannot raise
 *    it (the free plan's one seat is already taken by the workspace's own owner), and
 *  - a request that sends no `seatLimit` is capped by the plan rather than being unlimited.
 *
 * The paid control in each case is the other half: the cap must be the plan's number, not a blanket
 * refusal, so the same request on a workspace whose plan has no seat limit still succeeds.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-seat-cap-')), 'seat-cap.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const post = (body: unknown) => ({ method: 'POST' as const, body: JSON.stringify(body) })

let db: typeof import('@learning-hub/db')
let invites: typeof import('@/server/handlers/workspaces/invites/route')
let joinRoute: typeof import('@/server/handlers/workspaces/domains/join/route')

let seq = 0
/** A workspace owned by the session's own actor, so the invite route's member claim holds. */
function makeWorkspace(): { workspaceId: string; ownerId: string } {
  seq += 1
  const created = db.createWorkspace({
    name: `Seats ${seq}`,
    slug: `seats-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    // Creation is limited per creator, so each workspace names its own and the owner row is then
    // linked to the session's actor, which is what the invite route's member claim checks.
    creatorId: `u-seats-${seq}`,
    creatorEmail: 'owner@seats.com',
    creatorLanguage: 'en',
  })
  const row = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  db.getDb()
    .update(db.workspaceMembers)
    .set({ actorId: ownerActorId() })
    .where(eq(db.workspaceMembers.id, row.id))
    .run()
  return { workspaceId: created.workspaceId, ownerId: row.id }
}

/** The same workspace with no seat limit, the way the admin import tests set one up. */
function makePaidWorkspace(): { workspaceId: string; ownerId: string } {
  const made = makeWorkspace()
  db.saveEntitlementInputs({
    workspaceId: made.workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  return made
}

/**
 * A workspace the session's owner is NOT a member of, created by someone else, on the plan asked for,
 * with a verified domain that covers the owner's own address. The join route seats the caller, so a
 * join it is meant to allow needs a workspace the caller can actually join and an address that is
 * theirs; the free plan's one seat is already held by the founder's row, which is what the cap is
 * measured against here.
 */
function makeJoinableWorkspace(plan: 'free' | 'paid'): string {
  seq += 1
  const created = db.createWorkspace({
    name: `Joinable ${seq}`,
    slug: `joinable-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-founder-${seq}`,
    creatorEmail: 'founder@seats.com',
    creatorLanguage: 'en',
  })
  if (plan === 'paid')
    db.saveEntitlementInputs({
      workspaceId: created.workspaceId,
      planId: 'paid',
      grants: [],
      restrictions: [],
      resolvedAt: new Date().toISOString(),
      source: 'billing',
    })
  return created.workspaceId
}

/** A verified domain rule the joiner can use, written directly: the join route is what is under test. */
function openDomain(workspaceId: string, domain: string): void {
  db.getDb()
    .insert(db.workspaceDomains)
    .values({
      id: `dom-${workspaceId}-${domain}`,
      workspaceId,
      domain,
      verifiedAt: new Date().toISOString(),
      method: 'dns-txt',
      verificationOk: true,
      defaultRole: 'editor',
      joinEnabled: true,
    })
    .run()
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  invites = await import('@/server/handlers/workspaces/invites/route')
  joinRoute = await import('@/server/handlers/workspaces/domains/join/route')
})

describe('creating an invite (PRM-029)', () => {
  it('ignores a seat limit the request sends, and refuses past the free plan’s one seat', async () => {
    const { workspaceId, ownerId } = makeWorkspace()
    const res = await invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({
          workspaceId,
          actorId: ownerId,
          email: 'first@x.com',
          role: 'editor',
          seatLimit: 999,
        }),
      ),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'no_seat' })
  })

  it('is capped by the plan when the request sends no seat limit at all', async () => {
    const { workspaceId, ownerId } = makeWorkspace()
    const res = await invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({ workspaceId, actorId: ownerId, email: 'second@x.com', role: 'editor' }),
      ),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'no_seat' })
  })

  it('still invites on a plan with no seat limit, so the cap is the plan’s number', async () => {
    const { workspaceId, ownerId } = makePaidWorkspace()
    const res = await invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({ workspaceId, actorId: ownerId, email: 'third@x.com', role: 'editor' }),
      ),
    )
    expect(res.status).toBe(201)
  })
})

describe('joining through a verified domain (INV-004)', () => {
  it('ignores a seat limit the joiner sends, and refuses past the free plan’s one seat', async () => {
    const workspaceId = makeJoinableWorkspace('free')
    openDomain(workspaceId, 'seats.com')
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({
          workspaceId,
          // The owner's own address: the join route seats the caller, so the address has to be theirs.
          email: 'owner@seats.com',
          confirmedByJoiner: true,
          seatLimit: 999,
        }),
      ),
    )
    expect(res.status).toBe(400)
    expect(String((await res.json()).error)).toMatch(/seat limit/)
  })

  it('is capped by the plan when the joiner sends no seat limit at all', async () => {
    const workspaceId = makeJoinableWorkspace('free')
    openDomain(workspaceId, 'seats.com')
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId, email: 'owner@seats.com', confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(400)
    expect(String((await res.json()).error)).toMatch(/seat limit/)
  })

  it('still joins on a plan with no seat limit, so the cap is the plan’s number', async () => {
    const workspaceId = makeJoinableWorkspace('paid')
    openDomain(workspaceId, 'seats.com')
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId, email: 'owner@seats.com', confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(201)
  })
})
