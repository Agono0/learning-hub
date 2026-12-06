/**
 * Workspace invites API (L5d, spec 11 PRM-012, 021, 022, 024, 025, 029):
 * create + list + extend + the public link view. Every workspace route
 * starts with requirePrincipal, so a request without credentials is 401;
 * the link view is token-gated like the accept route.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-invites-api-')), 'invites.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({ method: 'POST' as const, body: JSON.stringify(body) })

let db: typeof import('@learning-hub/db')
let H: {
  invites: typeof import('@/server/handlers/workspaces/invites/route')
  extend: typeof import('@/server/handlers/workspaces/invites/extend/route')
  link: typeof import('@/server/handlers/invites/[token]/route')
}
let workspaceId: string
let ownerId: string
const ctx = (token: string) => ({ params: Promise.resolve({ token }) })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  H = {
    invites: await import('@/server/handlers/workspaces/invites/route'),
    extend: await import('@/server/handlers/workspaces/invites/extend/route'),
    link: await import('@/server/handlers/invites/[token]/route'),
  }
  // main's member-actor link (migration 431) ties a member row to an actor, and the
  // invites route now asserts that claim, so the workspace is created BY the paired
  // owner whose session the requests carry.
  const created = db.createWorkspace({
    name: 'Team',
    slug: `inv-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: ownerActorId(),
    creatorEmail: 'owner@team.com',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId
  const ownerRow = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === workspaceId)!
  ownerId = ownerRow.id
  // main's migration 431 links a member row to an actor and the invites route asserts
  // that claim, so the row is linked to the paired owner the requests carry.
  if (ownerRow.actorId === null) {
    db.getDb().update(db.workspaceMembers).set({ actorId: ownerActorId() }).run()
  }
  // This suite is about create, list, extend and the link view, not about seats, and the free plan
  // allows one seat, which the owner row already holds. The seat cap itself is covered by
  // seat-cap-from-plan.test.ts, so the fixture workspace is on a plan with no seat limit.
  db.saveEntitlementInputs({
    workspaceId,
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: new Date().toISOString(),
    source: 'billing',
  })
})

describe('workspace invite routes', () => {
  it('refuses requests without a principal (401)', async () => {
    expect(
      (await H.invites.POST(new Request(url('/api/workspaces/invites'), json({})))).status,
    ).toBe(401)
    expect(
      (await H.invites.GET(new Request(url('/api/workspaces/invites?workspaceId=x&viewerId=y'))))
        .status,
    ).toBe(401)
    expect(
      (await H.extend.POST(new Request(url('/api/workspaces/invites/extend'), json({})))).status,
    ).toBe(401)
  })

  it('creates, lists, extends and exposes the link state', async () => {
    const created = await H.invites.POST(
      Req(
        url('/api/workspaces/invites'),
        json({ workspaceId, actorId: ownerId, email: 'n@x.com', role: 'editor' }),
      ),
    )
    expect(created.status).toBe(201)
    const invite = await created.json()
    expect(invite.token).toMatch(/^lhi\./)

    const list = await H.invites.GET(
      Req(url(`/api/workspaces/invites?workspaceId=${workspaceId}&viewerId=${ownerId}`)),
    )
    expect(list.status).toBe(200)
    const view = await list.json()
    expect(view.pending.map((r: { id: string }) => r.id)).toContain(invite.inviteId)
    expect(JSON.stringify(view)).not.toContain('token')

    const extended = await H.extend.POST(
      Req(
        url('/api/workspaces/invites/extend'),
        json({ workspaceId, actorId: ownerId, inviteId: invite.inviteId }),
      ),
    )
    expect(extended.status).toBe(200)
    const again = await H.extend.POST(
      Req(
        url('/api/workspaces/invites/extend'),
        json({ workspaceId, actorId: ownerId, inviteId: invite.inviteId }),
      ),
    )
    expect(again.status).toBe(400)

    const link = await H.link.GET(
      new Request(url(`/api/invites/${invite.token}`)),
      ctx(invite.token),
    )
    expect(link.status).toBe(200)
    expect(await link.json()).toMatchObject({
      state: 'acceptable',
      role: 'editor',
      workspaceName: 'Team',
    })
    const bad = await H.link.GET(new Request(url('/api/invites/lhi.unknown')), ctx('lhi.unknown'))
    expect(bad.status).toBe(404)
  })

  it('rejects a forged member claim before changing the invite or its audit trail', async () => {
    const other = db.createWorkspace({
      name: 'Other team',
      slug: `other-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: 'another-actor',
      creatorEmail: 'other@team.com',
      creatorLanguage: 'en',
    })
    const otherOwner = db
      .getDb()
      .select()
      .from(db.workspaceMembers)
      .all()
      .find((member) => member.workspaceId === other.workspaceId)!
    const created = await H.invites.POST(
      Req(
        url('/api/workspaces/invites'),
        json({ workspaceId, actorId: ownerId, email: 'claim@x.com', role: 'viewer' }),
      ),
    )
    expect(created.status).toBe(201)
    const invite = await created.json()
    const beforeInvites = db.getDb().select().from(db.workspaceInvites).all()
    const beforeAudit = db.getDb().select().from(db.workspaceAuditLog).all()
    for (const claim of [
      { workspaceId, actorId: 'missing-member' },
      { workspaceId, actorId: otherOwner.id },
      { workspaceId: other.workspaceId, actorId: otherOwner.id },
    ]) {
      const refused = await H.extend.POST(
        Req(url('/api/workspaces/invites/extend'), json({ ...claim, inviteId: invite.inviteId })),
      )
      expect(refused.status).toBe(403)
      expect(await refused.json()).toMatchObject({ code: 'actor_mismatch' })
      expect(db.getDb().select().from(db.workspaceInvites).all()).toEqual(beforeInvites)
      expect(db.getDb().select().from(db.workspaceAuditLog).all()).toEqual(beforeAudit)
    }
    const allowed = await H.extend.POST(
      Req(
        url('/api/workspaces/invites/extend'),
        json({ workspaceId, actorId: ownerId, inviteId: invite.inviteId }),
      ),
    )
    expect(allowed.status).toBe(200)
    const audit = db
      .getDb()
      .select()
      .from(db.workspaceAuditLog)
      .all()
      .filter((row) => row.action === 'invite.extended' && row.target === invite.inviteId)
    expect(audit).toHaveLength(1)
    expect(audit[0].actor).toBe(ownerId)
  })

  it('answers 429 with retryAfterSeconds over the principal hour limit (PRM-025 rule 3)', async () => {
    let last: Response | null = null
    for (let i = 0; i < 21; i++) {
      last = await H.invites.POST(
        Req(
          url('/api/workspaces/invites'),
          json({ workspaceId, actorId: ownerId, email: `r${i}@x.com`, role: 'viewer' }),
        ),
      )
    }
    expect(last!.status).toBe(429)
    const body = await last!.json()
    expect(body.detail.retryAfterSeconds).toBeGreaterThan(0)
    expect(JSON.stringify(body)).not.toContain('@x.com')
  })
})
