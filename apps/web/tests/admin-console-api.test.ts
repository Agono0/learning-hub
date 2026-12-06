/**
 * The admin console's routes (spec 15.09 RPT-001 with 11.18 DRS-001, 15.09 DPA-001/DPA-002 and
 * 15.35 CSV-001/CSV-002), driven through the real handlers with real credentials.
 *
 * What this proves: an anonymous caller is refused before any row is read; an owner sees the
 * health rows and the agreement record; an agreement is accepted once and a second acceptance is
 * refused with the record it would have replaced; and the CSV dry run creates nothing while the
 * commit sends only the rows the dry run would invite.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createWorkspace,
  getDb,
  getWorkspaceSettings,
  saveEntitlementInputs,
  workspaceInvites,
  workspaceMembers,
} from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { GUARDED_ROUTES } from '@learning-hub/core/permissions/guard'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-admin-console-')), 'console.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

let health: typeof import('@/server/handlers/admin/health/route')
let agreements: typeof import('@/server/handlers/admin/agreements/route')
let dryRun: typeof import('@/server/handlers/admin/members/import/route')
let commit: typeof import('@/server/handlers/admin/members/import/commit/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>
const Req = (u: string, init?: RequestInit) => asOwner.request(u, init)

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  health = await import('@/server/handlers/admin/health/route')
  agreements = await import('@/server/handlers/admin/agreements/route')
  dryRun = await import('@/server/handlers/admin/members/import/route')
  commit = await import('@/server/handlers/admin/members/import/commit/route')
})

let seq = 0
async function makeWorkspace() {
  seq += 1
  const created = createWorkspace({
    name: `Console ${seq}`,
    slug: `console-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-console-${seq}`,
    creatorEmail: 'owner@console.com',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: asOwner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  // A paid plan has no seat limit, so the import tests are about row classification and not
  // about the free plan's single seat.
  saveEntitlementInputs({
    workspaceId: created.workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
  return { workspaceId: created.workspaceId as string }
}

const invitesFor = (workspaceId: string) =>
  getDb().select().from(workspaceInvites).where(eq(workspaceInvites.workspaceId, workspaceId)).all()

const storedAgreement = (workspaceId: string) =>
  getWorkspaceSettings(workspaceId).find((row) => row.key === 'admin.agreement')?.value as
    { version: number; acceptedAt: string | null; acceptedBy: string | null } | undefined

describe('admin console health', () => {
  it('refuses an anonymous caller', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await health.GET(new Request(url(`/api/admin/health?workspaceId=${workspaceId}`)))
    expect([401, 403]).toContain(res.status)
  })

  it('gives an owner one row per source, with the member row read', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await health.GET(Req(url(`/api/admin/health?workspaceId=${workspaceId}`)))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    const rows = body.rows as { key: string; state: string; line: string }[]
    expect(rows.map((row) => row.key)).toEqual([
      'plan_and_trial',
      'meters',
      'retention',
      'webhooks',
      'backup',
      'members',
    ])
    const members = rows.find((row) => row.key === 'members')!
    expect(members.state).not.toBe('unavailable')
    expect(members.line).toContain('seat')
    // The rows this route does not read are named, not silently green.
    expect(body.unreadSources).toContain('retention')
    expect(typeof body.computedAt).toBe('string')
  })
})

describe('admin console agreement', () => {
  it('accepts one version once and refuses a second acceptance', async () => {
    const { workspaceId } = await makeWorkspace()
    const before = await readJson(
      await agreements.GET(Req(url(`/api/admin/agreements?workspaceId=${workspaceId}`))),
    )
    expect((before.row as { accepted: boolean }).accepted).toBe(false)

    const accepted = await agreements.POST(
      Req(url('/api/admin/agreements'), post({ workspaceId, version: 4 })),
    )
    expect(accepted.status).toBe(200)
    const stored = storedAgreement(workspaceId)!
    expect(stored.version).toBe(4)
    expect(typeof stored.acceptedAt).toBe('string')
    expect(typeof stored.acceptedBy).toBe('string')

    const again = await agreements.POST(
      Req(url('/api/admin/agreements'), post({ workspaceId, version: 4 })),
    )
    expect(again.status).toBe(409)
    // The record it would have replaced is still the record.
    expect(storedAgreement(workspaceId)!.version).toBe(4)
  })

  it('refuses a version that does not exist', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await agreements.POST(
      Req(url('/api/admin/agreements'), post({ workspaceId, version: 99 })),
    )
    expect(res.status).toBe(400)
    expect(storedAgreement(workspaceId)).toBeUndefined()
  })
})

describe('admin console permissions', () => {
  const ROUTES = [
    'api/admin/health',
    'api/admin/agreements',
    'api/admin/members/import',
    'api/admin/members/import/commit',
  ]

  it('declares every new route as guarded, with a stated reason', () => {
    for (const path of ROUTES) {
      const reason = GUARDED_ROUTES[path]
      expect(typeof reason, path).toBe('string')
      // A reason that says nothing is not a reason: each one names the capability it needs.
      expect(reason.length, path).toBeGreaterThan(40)
      expect(reason, path).toMatch(/members\.read|settings\.workspace|members\.invite/)
    }
  })

  it('refuses a signed-in caller who holds no seat in the workspace', async () => {
    // A workspace this owner is not a member of: the session is real, the seat is not.
    seq += 1
    const foreign = createWorkspace({
      name: `Foreign ${seq}`,
      slug: `console-foreign-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorId: `u-foreign-${seq}`,
      creatorEmail: 'owner@foreign.com',
      creatorLanguage: 'en',
    })
    const workspaceId = foreign.workspaceId as string
    const refused = await commit.POST(
      Req(
        url('/api/admin/members/import/commit'),
        post({ workspaceId, csv: 'address,role\nstranger@example.com,viewer\n' }),
      ),
    )
    expect([401, 403]).toContain(refused.status)
    // Nothing was created for a caller with no seat.
    expect(invitesFor(workspaceId)).toHaveLength(0)
    const healthRefused = await health.GET(Req(url(`/api/admin/health?workspaceId=${workspaceId}`)))
    expect([401, 403]).toContain(healthRefused.status)
    const agreementsRefused = await agreements.POST(
      Req(url('/api/admin/agreements'), post({ workspaceId, version: 4 })),
    )
    expect([401, 403]).toContain(agreementsRefused.status)
  })
})

describe('admin console member import', () => {
  const csv =
    'address,role\nnew-one@example.com,viewer\nnot-an-address,viewer\nowner@console.com,owner\n'

  it('classifies every row and creates nothing', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await dryRun.POST(Req(url('/api/admin/members/import'), post({ workspaceId, csv })))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.createsNothing).toBe(true)
    const counts = body.counts as Record<string, number>
    expect(counts.would_invite).toBe(1)
    expect(counts.invalid_address).toBe(1)
    // The workspace's own owner is a member here, so that row is not a new invite.
    expect(counts.already_member).toBe(1)
    expect(invitesFor(workspaceId)).toHaveLength(0)
  })

  it('sends only the rows the dry run would invite, and reports the rest', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await commit.POST(
      Req(url('/api/admin/members/import/commit'), post({ workspaceId, csv })),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    const sent = body.sent as { address: string; invitationId: string; link: string | null }[]
    expect(sent).toHaveLength(1)
    expect(sent[0].address).toBe('new-one@example.com')
    // The invitation link is the only way the admin can hand this invitation over.
    expect(sent[0].link).toMatch(/^\/invite\//)
    expect(body.skipped).toBe(2)
    const invites = invitesFor(workspaceId)
    expect(invites).toHaveLength(1)
    expect(invites[0].email).toBe('new-one@example.com')
  })

  it('refuses an anonymous commit', async () => {
    const { workspaceId } = await makeWorkspace()
    const res = await commit.POST(
      new Request(url('/api/admin/members/import/commit'), post({ workspaceId, csv })),
    )
    expect([401, 403]).toContain(res.status)
    expect(invitesFor(workspaceId)).toHaveLength(0)
  })
})
