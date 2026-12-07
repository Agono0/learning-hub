/**
 * Acceptance is where a seat is taken, so acceptance is where the cap is checked (#2758, PRM-029
 * rule 5).
 *
 * `acceptInvite` carried the guard already, but the only cap it ever saw was `opts.seatLimit`, which
 * nothing passed: the route called it with the body's fields and no limit, so the guard ran with
 * `null` and returned before counting. A workspace at its cap therefore admitted an invite that had
 * been minted while there was room, which is the one case rule 5 exists for.
 *
 * The cap is derived here from the workspace the invite belongs to, inside the same transaction that
 * writes the member row, so an invite cannot be used to walk past the plan.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-accept-seat-')), 'accept.db')

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const post = (body: unknown) => ({ method: 'POST' as const, body: JSON.stringify(body) })

let db: typeof import('@learning-hub/db')
let accept: typeof import('@/server/handlers/invites/accept/route')

let seq = 0

/**
 * A workspace founded by someone else, on the plan asked for. The session's owner is not a member,
 * so accepting an invite is the ordinary case; the founder holds the free plan's one seat, which is
 * what makes the workspace full before anyone accepts.
 */
function makeFoundedWorkspace(plan: 'free' | 'paid'): { workspaceId: string; founderId: string } {
  seq += 1
  const created = db.createWorkspace({
    name: `Accept ${seq}`,
    slug: `accept-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `u-accept-founder-${seq}`,
    creatorEmail: 'founder@accept.test',
    creatorLanguage: 'en',
  })
  if (plan === 'paid') {
    db.saveEntitlementInputs({
      workspaceId: created.workspaceId,
      planId: 'paid',
      grants: [],
      restrictions: [],
      resolvedAt: new Date().toISOString(),
      source: 'billing',
    })
  }
  const founder = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  return { workspaceId: created.workspaceId, founderId: founder.id }
}

/** An invite minted while there was room: the guard is skipped here so the row exists to accept. */
function mintInvite(workspaceId: string, founderId: string, email: string): string {
  const { token } = db.createInvite(
    { workspaceId, actorId: founderId, email, role: 'editor' },
    { seatLimit: null },
  )
  return token
}

const memberEmails = (workspaceId: string): string[] =>
  db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .filter((m) => m.workspaceId === workspaceId)
    .map((m) => m.email)

beforeAll(async () => {
  db = await import('@learning-hub/db')
  accept = await import('@/server/handlers/invites/accept/route')
})

describe('accepting an invite when the workspace is at its cap (PRM-029 rule 5)', () => {
  it('refuses with no_seat, and writes no member row', async () => {
    const { workspaceId, founderId } = makeFoundedWorkspace('free')
    const token = mintInvite(workspaceId, founderId, 'joiner@accept.test')
    const before = memberEmails(workspaceId).length

    const res = await accept.POST(
      Req(url('/api/invites/accept'), post({ token, signedInEmail: 'joiner@accept.test' })),
    )

    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'no_seat' })
    expect(memberEmails(workspaceId).length).toBe(before)
    expect(memberEmails(workspaceId)).not.toContain('joiner@accept.test')
  })

  it('still seats the same invite on a plan with no seat limit, so the cap is the plan’s number', async () => {
    const { workspaceId, founderId } = makeFoundedWorkspace('paid')
    const token = mintInvite(workspaceId, founderId, 'joiner@accept.test')

    const res = await accept.POST(
      Req(url('/api/invites/accept'), post({ token, signedInEmail: 'joiner@accept.test' })),
    )

    expect(res.status).toBe(201)
    expect(memberEmails(workspaceId)).toContain('joiner@accept.test')
  })
})
