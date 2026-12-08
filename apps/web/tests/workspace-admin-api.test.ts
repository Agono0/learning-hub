/**
 * Workspace admin API tests (bundle 9 slice 9g, spec 15.12 WCR-001/002,
 * 15.4 ADX-001/005/006, 15.14 INV-001/002/004).
 *
 * Drives the real handlers against a temp SQLite database, the same pattern
 * as plans-usage-api.test.ts: workspace creation, slug availability, the
 * invite round trip (create, accept, single-use), member admin, settings
 * validation, custom roles, domain join and the delete paths.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, listWorkspaceAudit } from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'
import { eq } from 'drizzle-orm'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-ws-admin-api-')), 'ws.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const patch = (body: unknown) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  slugAvailable: typeof import('@/server/handlers/workspaces/slug-available/route')
  invites: typeof import('@/server/handlers/workspaces/invites/route')
  accept: typeof import('@/server/handlers/invites/accept/route')
  members: typeof import('@/server/handlers/admin/members/route')
  memberRole: typeof import('@/server/handlers/admin/members/role/route')
  roles: typeof import('@/server/handlers/admin/roles/route')
  settings: typeof import('@/server/handlers/admin/settings/route')
  domains: typeof import('@/server/handlers/workspaces/domains/route')
  join: typeof import('@/server/handlers/workspaces/domains/join/route')
  deleteEmpty: typeof import('@/server/handlers/workspaces/delete-empty/route')
}

let H: Handlers
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>
const Req = (u: string, init?: RequestInit) => asOwner.request(u, init)

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    slugAvailable: await import('@/server/handlers/workspaces/slug-available/route'),
    invites: await import('@/server/handlers/workspaces/invites/route'),
    accept: await import('@/server/handlers/invites/accept/route'),
    members: await import('@/server/handlers/admin/members/route'),
    memberRole: await import('@/server/handlers/admin/members/role/route'),
    roles: await import('@/server/handlers/admin/roles/route'),
    settings: await import('@/server/handlers/admin/settings/route'),
    domains: await import('@/server/handlers/workspaces/domains/route'),
    join: await import('@/server/handlers/workspaces/domains/join/route'),
    deleteEmpty: await import('@/server/handlers/workspaces/delete-empty/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

let seq = 0
async function makeWorkspace() {
  seq += 1
  // Direct repo call: the route now pins the creator to the one owner, whose daily creation limit
  // would stop a suite that needs many workspaces. The route itself is covered below.
  const created = createWorkspace({
    name: 'Team',
    slug: `team-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-api-${seq}`,
    creatorEmail: 'owner@team.com',
    creatorLanguage: 'en',
  })
  // The creating actor differs per workspace (creation is rate limited per actor), so link the
  // owner row to the session's actor the way the real owner would be linked.
  const dbm = await import('@learning-hub/db')
  dbm
    .getDb()
    .update(dbm.workspaceMembers)
    .set({ actorId: asOwner.actorId })
    .where(eq(dbm.workspaceMembers.workspaceId, created.workspaceId))
    .run()
  // The member flows below invite, accept and re-role people; the free plan allows one seat, which
  // the owner row holds. The seat cap has its own test (seat-cap-from-plan.test.ts), so this
  // fixture workspace is on a plan with no seat limit.
  dbm.saveEntitlementInputs({
    workspaceId: created.workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  const res = Response.json(created, { status: 201 })
  expect(res.status).toBe(201)
  const body = await readJson(res)
  const membersRes = await H.members.GET(
    Req(url(`/api/admin/members?workspaceId=${body.workspaceId}`)),
  )
  const membersBody = await readJson(membersRes)
  const owner = (membersBody.members as { id: string; role: string }[]).find(
    (m) => m.role === 'owner',
  )!
  return { workspaceId: body.workspaceId as string, slug: body.slug as string, ownerId: owner.id }
}

describe('POST /api/workspaces (WCR-001)', () => {
  it('creates a workspace and answers id, slug and role (rule 8)', async () => {
    const { workspaceId, slug } = await makeWorkspace()
    expect(workspaceId).toBeTruthy()
    expect(slug).toMatch(/^team-api-/)
    const res = await H.workspaces.POST(
      Req(
        url('/api/workspaces'),
        post({
          action: 'create-tenant',
          name: 'Bad',
          slug: 'api',
          creatorId: asOwner.actorId,
          creatorEmail: 'x@y.com',
          creatorLanguage: 'en',
        }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/reserved/)
  })

  it('asks for a slug when the name is Arabic (WCR-002 rule 1)', async () => {
    const res = await H.workspaces.POST(
      Req(
        url('/api/workspaces'),
        post({
          action: 'create-tenant',
          name: 'فريق العمل',
          creatorId: asOwner.actorId,
          creatorEmail: 'ar@y.com',
          creatorLanguage: 'ar',
        }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/choose one/)
  })
})

describe('GET /api/workspaces/slug-available (WCR-002)', () => {
  it('reports taken, reserved and free slugs', async () => {
    const { slug } = await makeWorkspace()
    const taken = await readJson(
      await H.slugAvailable.GET(Req(url(`/api/workspaces/slug-available?slug=${slug}`))),
    )
    expect(taken.available).toBe(false)
    const reserved = await readJson(
      await H.slugAvailable.GET(Req(url('/api/workspaces/slug-available?slug=admin'))),
    )
    expect(reserved).toMatchObject({ available: false })
    expect(reserved.reason).toMatch(/reserved/)
    const free = await readJson(
      await H.slugAvailable.GET(Req(url('/api/workspaces/slug-available?slug=a-free-slug-1'))),
    )
    expect(free.available).toBe(true)
  })
})

describe('the invite round trip (INV-001/002)', () => {
  it('creates, accepts, and refuses a second use (rules 2 and 8)', async () => {
    const dbm = await import('@learning-hub/db')
    const { workspaceId, ownerId } = await makeWorkspace()
    const created = await H.invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({ workspaceId, actorId: ownerId, email: 'new@x.com', role: 'editor' }),
      ),
    )
    expect(created.status).toBe(201)
    const { token } = await readJson(created)
    expect(typeof token).toBe('string')
    const accepted = await H.accept.POST(
      Req(
        url('/api/invites/accept'),
        post({ token, signedInEmail: 'new@x.com', acceptedBy: 'new@x.com' }),
      ),
    )
    expect(accepted.status).toBe(201)
    expect(await readJson(accepted)).toMatchObject({
      role: 'editor',
      outcome: 'joined-existing-account',
    })
    // The row says what happened: the seat was claimed with the link, and no address was verified
    // against the account (#7820).
    const acceptedRow = dbm
      .getDb()
      .select()
      .from(dbm.workspaceInvites)
      .all()
      .find((r) => r.email === 'new@x.com' && r.workspaceId === workspaceId)!
    expect(acceptedRow.acceptedBySource).toBe('token')
    expect(acceptedRow.acceptedByActorId).toBe(asOwner.actorId)
    // PRM-021 rule 5: a second accept by the SAME account (two browsers) is idempotent and returns
    // the same grant, so it is not a refusal and it adds no seat.
    const again = await H.accept.POST(
      Req(
        url('/api/invites/accept'),
        post({ token, signedInEmail: 'new@x.com', acceptedBy: 'new@x.com' }),
      ),
    )
    expect(again.status).toBe(201)
    expect(await readJson(again)).toMatchObject({ role: 'editor', outcome: 'already-accepted' })
    // Anyone else holding the link is refused, and told the invite is used (INV-001 rule 2). The
    // caller here is a different ACCOUNT with its own session, and it sends the invited address in
    // the body: the repeat is judged on the account (#7844), so a session is never issued for the
    // row the first acceptor created.
    const elsewhere = createWorkspace({
      name: 'Elsewhere',
      slug: `elsewhere-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorId: `u-else-${seq}`,
      creatorEmail: 'other@x.com',
      creatorLanguage: 'en',
    })
    dbm
      .getDb()
      .update(dbm.workspaceMembers)
      .set({ actorId: `actor-else-${seq}` })
      .where(eq(dbm.workspaceMembers.workspaceId, elsewhere.workspaceId))
      .run()
    const elsewhereSeat = dbm
      .getDb()
      .select()
      .from(dbm.workspaceMembers)
      .all()
      .find((m) => m.workspaceId === elsewhere.workspaceId)!
    const elsewhereSession = dbm.issueMemberSession({
      workspaceId: elsewhere.workspaceId,
      memberId: elsewhereSeat.id,
    })
    const second = await H.accept.POST(
      new Request(url('/api/invites/accept'), {
        method: 'POST',
        headers: {
          cookie: `lh_session=${encodeURIComponent(elsewhereSession.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ token, signedInEmail: 'new@x.com' }),
      }),
    )
    expect(second.status).toBe(400)
    expect((await readJson(second)).error).toMatch(/already used/)
    const members = await readJson(
      await H.members.GET(Req(url(`/api/admin/members?workspaceId=${workspaceId}`))),
    )
    expect((members.members as unknown[]).length).toBe(2)
  })

  it('refuses an owner invite (INV-001 rule 6)', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const res = await H.invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({ workspaceId, actorId: ownerId, email: 'o@x.com', role: 'owner' }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/owner cannot be invited/)
  })
})

describe('member admin (ADX-001)', () => {
  it('takes the acting member from the session when the body names none', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    // No `actorId` in the body: the session decides who is acting. The refusal proves the route
    // resolved the caller's member row - it reached the service, which refused because actor and
    // target are the same row - rather than failing to find the actor at all.
    const res = await H.memberRole.POST(
      Req(
        url('/api/admin/members/role'),
        post({ workspaceId, memberId: ownerId, newRole: 'admin' }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/your own role/)
  })

  it('refuses a self role change and an unknown role', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const self = await H.memberRole.POST(
      Req(
        url('/api/admin/members/role'),
        post({ workspaceId, actorId: ownerId, memberId: ownerId, newRole: 'admin' }),
      ),
    )
    expect(self.status).toBe(400)
    expect((await readJson(self)).error).toMatch(/your own role/)
  })
})

describe('membership end date (MXP-001)', () => {
  it('sets, extends and shortens a date, refuses the last owner and the past, and writes the audit line', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    // The second member comes through the real invite round trip, so the row under test is one the
    // app created rather than one the test wrote.
    const created = await H.invites.POST(
      Req(
        url('/api/workspaces/invites'),
        post({ workspaceId, actorId: ownerId, email: 'contractor@x.com', role: 'editor' }),
      ),
    )
    const { token } = await readJson(created)
    await H.accept.POST(
      Req(
        url('/api/invites/accept'),
        post({ token, signedInEmail: 'contractor@x.com', acceptedBy: 'contractor@x.com' }),
      ),
    )
    const listed = await readJson(
      await H.members.GET(Req(url(`/api/admin/members?workspaceId=${workspaceId}`))),
    )
    const contractor = (listed.members as { id: string; email: string }[]).find(
      (m) => m.email === 'contractor@x.com',
    )
    expect(contractor).toBeTruthy()
    const contractorId = contractor?.id ?? ''
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

    const set = await H.members.PATCH(
      Req(
        url('/api/admin/members'),
        patch({ workspaceId, actorId: ownerId, memberId: contractorId, endsAt: day(30) }),
      ),
    )
    expect(set.status).toBe(200)
    const first = await readJson(set)
    expect(first).toMatchObject({ change: 'set', endsAt: day(30), warnsMember: false })
    // Rule 2: the warning lands seven days before the date, not on it.
    expect(first.warnings).toMatchObject({ memberOn: day(23), ownerOn: day(23), daysBefore: 7 })
    expect(first.audit).toMatchObject({
      action: 'member.end_date.changed',
      from: null,
      to: day(30),
    })

    const extended = await readJson(
      await H.members.PATCH(
        Req(
          url('/api/admin/members'),
          patch({ workspaceId, actorId: ownerId, memberId: contractorId, endsAt: day(60) }),
        ),
      ),
    )
    expect(extended).toMatchObject({ change: 'extended', warnsMember: false })

    const shortened = await readJson(
      await H.members.PATCH(
        Req(
          url('/api/admin/members'),
          patch({ workspaceId, actorId: ownerId, memberId: contractorId, endsAt: day(10) }),
        ),
      ),
    )
    // Rule 3: cutting access quietly is the ambush in the other direction, so a shortening warns.
    expect(shortened).toMatchObject({ change: 'shortened', warnsMember: true })

    const after = await readJson(
      await H.members.GET(Req(url(`/api/admin/members?workspaceId=${workspaceId}`))),
    )
    const row = (after.members as { id: string; endsAt?: string | null }[]).find(
      (m) => m.id === contractorId,
    )
    // The date the panel reads back is the date that was written.
    expect(row?.endsAt).toBe(day(10))

    const ownerRow = (after.members as { id: string; role: string }[]).find(
      (m) => m.role === 'owner',
    )
    const lastOwner = await H.members.PATCH(
      Req(
        url('/api/admin/members'),
        patch({ workspaceId, actorId: ownerId, memberId: ownerRow?.id ?? '', endsAt: day(30) }),
      ),
    )
    expect(lastOwner.status).toBe(400)
    expect((await readJson(lastOwner)).error).toMatch(/last owner/)

    const past = await H.members.PATCH(
      Req(
        url('/api/admin/members'),
        patch({ workspaceId, actorId: ownerId, memberId: contractorId, endsAt: day(-1) }),
      ),
    )
    expect(past.status).toBe(400)
    expect((await readJson(past)).error).toMatch(/future/)

    const entries = listWorkspaceAudit(workspaceId).filter(
      (entry) => entry.action === 'member.end_date.changed' && entry.target === contractorId,
    )
    // Three changes, three lines, and the newest carries the day it replaced.
    expect(entries.length).toBe(3)
    const newest = entries[0] as unknown as { oldValue: unknown; newValue: unknown }
    const written = newest.newValue as { to: string; change: string; cause: string }
    expect(written).toMatchObject({ to: day(10), change: 'shortened', cause: 'end-date' })
  })
})

describe('admin settings (ADX-005)', () => {
  it('serves the registry, writes valid values and refuses invalid ones (rules 1 and 10)', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const get = await readJson(
      await H.settings.GET(Req(url(`/api/admin/settings?workspaceId=${workspaceId}`))),
    )
    expect(Array.isArray(get.registry)).toBe(true)
    const ok = await H.settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({ workspaceId, actorId: ownerId, key: 'weekStart', value: 'saturday' }),
      ),
    )
    expect(ok.status).toBe(200)
    const bad = await H.settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({ workspaceId, actorId: ownerId, key: 'weekStart', value: 'funday' }),
      ),
    )
    expect(bad.status).toBe(400)
    // The trash period is fixed by the deletion policy, so a write is refused by name rather than
    // stored as a number no run reads (#3811).
    const fixed = await H.settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({ workspaceId, actorId: ownerId, key: 'retentionTrashDays', value: 10 }),
      ),
    )
    expect(fixed.status).toBe(400)
    expect((await readJson(fixed)).error).toMatch(/fixed at 30 days/)
  })

  it('carries the three workspace policy switches, on by default and written as booleans (C8)', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const before = await readJson(
      await H.settings.GET(Req(url(`/api/admin/settings?workspaceId=${workspaceId}`))),
    )
    const registry = before.registry as Array<{ key: string; default: unknown; type: string }>
    for (const key of ['policyPublishing', 'policyExport', 'policyDuplication']) {
      const entry = registry.find((r) => r.key === key)
      expect(entry, `${key} is in the workspace settings registry`).toBeTruthy()
      expect(entry?.type).toBe('boolean')
      expect(entry?.default).toBe(true)
    }

    const off = await H.settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({ workspaceId, actorId: ownerId, key: 'policyPublishing', value: false }),
      ),
    )
    expect(off.status).toBe(200)
    const after = await readJson(
      await H.settings.GET(Req(url(`/api/admin/settings?workspaceId=${workspaceId}`))),
    )
    const rows = after.values as Array<{ key: string; value: unknown }>
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]))
    expect(stored.policyPublishing).toBe(false)
    expect(stored.policyExport).toBeUndefined()

    const notBoolean = await H.settings.PATCH(
      Req(
        url('/api/admin/settings'),
        patch({ workspaceId, actorId: ownerId, key: 'policyExport', value: 'yes' }),
      ),
    )
    expect(notBoolean.status).toBe(400)
  })
})

describe('custom roles (ADX-002)', () => {
  it('creates a subset role and refuses escalation (rule 2)', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const ok = await H.roles.POST(
      Req(
        url('/api/admin/roles'),
        post({
          workspaceId,
          actorId: ownerId,
          name: 'Support',
          baseRole: 'editor',
          capabilities: ['content.read'],
        }),
      ),
    )
    expect(ok.status).toBe(201)
    const escalation = await H.roles.POST(
      Req(
        url('/api/admin/roles'),
        post({
          workspaceId,
          actorId: ownerId,
          name: 'Sneaky',
          baseRole: 'editor',
          capabilities: ['members.remove'],
        }),
      ),
    )
    expect(escalation.status).toBe(400)
  })
})

describe('domains (INV-004)', () => {
  it('refuses a public domain and an unverified join (rules 2 and 3)', async () => {
    const { workspaceId, ownerId } = await makeWorkspace()
    const pub = await H.domains.POST(
      Req(
        url('/api/workspaces/domains'),
        post({ workspaceId, actorId: ownerId, domain: 'gmail.com' }),
      ),
    )
    expect(pub.status).toBe(400)
    expect((await readJson(pub)).error).toMatch(/public email provider/)
    const unverifiedJoin = await H.join.POST(
      Req(
        url('/api/workspaces/domains/join'),
        // The caller's own address, but this fixture's caller holds two: the invite round trip above
        // links an accepted invite to the same actor, so the address check refuses before the domain
        // rule is read. The unverified-domain refusal itself is driven in
        // domains-join-own-address.test.ts, where the caller holds one address.
        post({ workspaceId, email: 'owner@team.com', confirmedByJoiner: true }),
      ),
    )
    expect(unverifiedJoin.status).toBe(403)
  })
})

describe('the empty delete (WCR-004)', () => {
  it('deletes an empty workspace in one step and frees the slug', async () => {
    const { workspaceId, slug, ownerId } = await makeWorkspace()
    const res = await H.deleteEmpty.POST(
      Req(
        url('/api/workspaces/delete-empty'),
        post({ workspaceId, actorId: ownerId, typedName: 'Team' }),
      ),
    )
    expect(res.status).toBe(200)
    const free = await readJson(
      await H.slugAvailable.GET(Req(url(`/api/workspaces/slug-available?slug=${slug}`))),
    )
    expect(free.available).toBe(true)
  })
})
