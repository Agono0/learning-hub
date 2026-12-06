/**
 * The domain join seats the caller, not the address in the request.
 *
 * A verified domain rule says which addresses may join a workspace. It says nothing about who is
 * typing one, and the route used to pass the body's `email` straight to `joinViaDomain`, which
 * checks only that the address ends with a verified domain of the workspace it was given. So a
 * caller could name any address at that domain and be seated as it - the one route in the product
 * that hands out membership, granting it in someone else's name.
 *
 * `requireOwnAddress` is the check: the address must be one of the caller's own, and the two answers
 * that are not a single address are refused rather than guessed. The cases below are driven through
 * the route, not through the helper, except where a caller with no member row cannot be produced
 * after a workspace exists in the file (case 1, which therefore runs first).
 *
 * The positive case is here for the same reason the seat-cap suite keeps one: a refusal that also
 * refuses the real join would pass a test written only against refusals.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-join-own-')), 'join-own.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const post = (body: unknown) => ({ method: 'POST' as const, body: JSON.stringify(body) })

let db: typeof import('@learning-hub/db')
let joinRoute: typeof import('@/server/handlers/workspaces/domains/join/route')

let seq = 0

/** The address the test owner holds a seat under, in every workspace this suite creates for them. */
const OWN_ADDRESS = 'owner@seats-own.com'

/** A workspace whose creator row belongs to the session's actor, so OWN_ADDRESS is the caller's own. */
function makeOwnWorkspace(): string {
  seq += 1
  const created = db.createWorkspace({
    name: `Own ${seq}`,
    slug: `own-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-own-${seq}`,
    creatorEmail: OWN_ADDRESS,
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
  return created.workspaceId
}

/**
 * A workspace the caller is NOT a member of, on a plan with no seat limit, with a verified domain
 * that covers the caller's own address. This is the join the route is for.
 */
function makeJoinableWorkspace(domain: string): string {
  seq += 1
  const created = db.createWorkspace({
    name: `Joinable ${seq}`,
    slug: `joinable-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-other-${seq}`,
    creatorEmail: `founder@${domain}`,
    creatorLanguage: 'en',
  })
  db.saveEntitlementInputs({
    workspaceId: created.workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  openDomain(created.workspaceId, domain)
  return created.workspaceId
}

/** A verified domain rule, written directly: the join route is what is under test. */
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

/** Every member row in the file with this address, whatever workspace it belongs to. */
function rowsFor(email: string) {
  return db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .filter((m) => m.email === email.toLowerCase())
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  joinRoute = await import('@/server/handlers/workspaces/domains/join/route')
})

describe('joining through a verified domain seats the caller', () => {
  it('refuses a caller whose account is on no member row at all', async () => {
    // Runs before any workspace exists: after that the owner always holds a row, and the point of
    // this case is the caller for whom nothing proves an address.
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId: 'ws-nowhere', email: OWN_ADDRESS, confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('address_unknown')
  })

  it('refuses an address the caller does not hold, and writes no member row for it', async () => {
    const workspaceId = makeOwnWorkspace()
    openDomain(workspaceId, 'seats-own.com')
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({
          workspaceId,
          email: 'someone.else@seats-own.com',
          confirmedByJoiner: true,
        }),
      ),
    )
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('not_your_address')
    expect(rowsFor('someone.else@seats-own.com')).toHaveLength(0)
  })

  it('joins with the caller’s own address, and the seat names the caller as its actor', async () => {
    makeOwnWorkspace()
    const workspaceId = makeJoinableWorkspace('seats-own.com')
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId, email: OWN_ADDRESS, confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(201)
    const joined = rowsFor(OWN_ADDRESS).filter((m) => m.workspaceId === workspaceId)
    expect(joined).toHaveLength(1)
    // The seat belongs to the account that took it, so the session can act on it afterwards.
    expect(joined[0]!.actorId).toBe(ownerActorId())
  })

  it('refuses a join into a workspace with no verified domain covering the address', async () => {
    // Rule 3 from the other side: the caller holds the address it sends, and the workspace has no
    // domain rule, so the join is refused for the rule rather than for the address.
    const workspaceId = makeOwnWorkspace()
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId, email: OWN_ADDRESS, confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(400)
    expect(String((await res.json()).error)).toMatch(/no join rule/)
  })

  it('refuses when the caller’s own rows disagree about their address', async () => {
    const workspaceId = makeOwnWorkspace()
    openDomain(workspaceId, 'seats-own.com')
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: `m-disagree-${seq}`,
        workspaceId,
        email: 'also-me@other-address.com',
        displayName: 'also-me@other-address.com',
        role: 'editor',
        state: 'active',
        joinedAt: new Date().toISOString(),
        actorId: ownerActorId(),
        updatedAt: Date.now(),
      })
      .run()
    const res = await joinRoute.POST(
      Req(
        url('/api/workspaces/domains/join'),
        post({ workspaceId, email: OWN_ADDRESS, confirmedByJoiner: true }),
      ),
    )
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('address_ambiguous')
  })
})
