/**
 * Page grants and share links (PRM-004 to PRM-011, PRM-107): the ceiling, deny, expiry, link
 * hashing and revocation, over the real handlers with the owner's credentials.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-access-')), 'access.db')

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(url(u), {
    ...init,
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
  })
const send = (u: string, method: string, body: unknown) =>
  Req(u, { method, body: JSON.stringify(body) })
const json = async (r: Response) => (await r.json()) as Record<string, any>

let G: typeof import('@/server/handlers/access/grants/route')
let L: typeof import('@/server/handlers/access/links/route')
let schema: typeof import('@learning-hub/db')
let db: import('@learning-hub/db').LearningHubDB

beforeAll(async () => {
  G = await import('@/server/handlers/access/grants/route')
  L = await import('@/server/handlers/access/links/route')
  schema = await import('@learning-hub/db')
  db = schema.getDb()
})

let seq = 0
function makeWorkspace() {
  seq += 1
  const ws = schema.createWorkspace({
    name: `Access ${seq}`,
    slug: `access-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-access-${seq}`,
    creatorEmail: 'owner@access.com',
    creatorLanguage: 'en',
  }).workspaceId
  const ownerId = db
    .select()
    .from(schema.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === ws)!.id
  const add = (handle: string, role: string) => {
    const id = `${handle}-${ws}`
    db.insert(schema.workspaceMembers)
      .values({
        id,
        workspaceId: ws,
        email: `${handle}@access.com`,
        displayName: handle,
        role,
        state: 'active',
      })
      .run()
    return id
  }
  return { ws, ownerId, add }
}
const grant = (ws: string, by: string, over: Record<string, unknown>) =>
  G.POST(
    send('/api/access/grants', 'POST', {
      workspaceId: ws,
      viewerMemberId: by,
      pageId: 'p1',
      principalId: 'someone',
      role: 'viewer',
      ...over,
    }),
  )

describe('credentials', () => {
  it('refuses both routes without a principal', async () => {
    const bare = (m: string) =>
      new Request(url('/api/access/grants?workspaceId=w&viewerMemberId=m&pageId=p'), {
        method: m,
        body: m === 'POST' ? '{}' : undefined,
      })
    expect((await G.GET(bare('GET'))).status).toBe(401)
    expect((await G.POST(bare('POST'))).status).toBe(401)
    expect((await G.DELETE(bare('DELETE'))).status).toBe(401)
    expect((await L.GET(bare('GET'))).status).toBe(401)
    expect((await L.POST(bare('POST'))).status).toBe(401)
    expect((await L.DELETE(bare('DELETE'))).status).toBe(401)
  })
})

describe('grants', () => {
  it('lets an admin grant editor, lists it, replaces it, and audits both', async () => {
    const { ws, add } = makeWorkspace()
    const admin = add('adm', 'admin')
    const first = await json(
      await grant(ws, admin, { role: 'editor', scope: 'tree', pageTitle: 'Plan' }),
    )
    expect(first.grant).toMatchObject({ role: 'editor', scope: 'tree', effect: 'allow' })
    const again = await json(await grant(ws, admin, { role: 'commenter' }))
    expect(again.grant.id).toBe(first.grant.id)
    const list = await json(
      await G.GET(Req(`/api/access/grants?workspaceId=${ws}&viewerMemberId=${admin}&pageId=p1`)),
    )
    expect(list.grants).toHaveLength(1)
    expect(list.grants[0].role).toBe('commenter')
    const log = db
      .select()
      .from(schema.workspaceAuditLog)
      .all()
      .filter((r) => r.workspaceId === ws && r.action === 'grant.created')
    expect(log).toHaveLength(2)
    expect(log[0]!.targetTitle).toBe('Plan')
  })

  it('refuses a role above the actor (ceiling), owner, and an actor with no sharing capability', async () => {
    const { ws, add } = makeWorkspace()
    const editor = add('ed', 'editor')
    const viewer = add('vw', 'viewer')
    const admin = add('adm2', 'admin')
    expect((await grant(ws, editor, { role: 'admin' })).status).toBe(403)
    expect((await grant(ws, admin, { role: 'owner' })).status).toBe(403)
    expect((await grant(ws, viewer, { role: 'viewer' })).status).toBe(403)
    expect((await grant(ws, 'ghost', { role: 'viewer' })).status).toBe(403)
    expect((await grant(ws, admin, { role: 'god' })).status).toBeGreaterThanOrEqual(400)
  })

  it('rejects an expiry in the past, and a non member reads an empty list', async () => {
    const { ws, add } = makeWorkspace()
    const admin = add('adm3', 'admin')
    expect((await grant(ws, admin, { expiresAtMs: 1000 })).status).toBeGreaterThanOrEqual(400)
    const list = await json(
      await G.GET(Req(`/api/access/grants?workspaceId=${ws}&viewerMemberId=stranger&pageId=p1`)),
    )
    expect(list.grants).toEqual([])
  })

  it('removes a grant and resolves the effective role with deny, tree and expiry', async () => {
    const { ws, add } = makeWorkspace()
    const admin = add('adm4', 'admin')
    const reader = add('rd', 'viewer')
    const g = await json(
      await grant(ws, admin, {
        principalId: reader,
        role: 'editor',
        scope: 'tree',
        pageId: 'parent',
      }),
    )
    const via = schema.resolveMemberPageRole({
      workspaceId: ws,
      memberId: reader,
      pageId: 'child',
      ancestorIds: ['parent'],
    })
    expect(via).toMatchObject({ role: 'editor', source: 'tree' })
    await grant(ws, admin, { principalId: reader, role: 'viewer', effect: 'deny', pageId: 'child' })
    expect(
      schema.resolveMemberPageRole({
        workspaceId: ws,
        memberId: reader,
        pageId: 'child',
        ancestorIds: ['parent'],
      }),
    ).toMatchObject({ role: null, denied: true })
    const gone = await json(
      await G.DELETE(
        send(
          `/api/access/grants?workspaceId=${ws}&viewerMemberId=${admin}&grantId=${g.grant.id}`,
          'DELETE',
          undefined,
        ),
      ),
    )
    expect(gone.removed).toBe(true)
    expect(
      schema.resolveMemberPageRole({ workspaceId: ws, memberId: reader, pageId: 'parent' }),
    ).toMatchObject({ role: 'viewer', source: 'workspace' })
    // An expired grant stops counting without being deleted.
    await grant(ws, admin, {
      principalId: reader,
      role: 'editor',
      pageId: 'p9',
      expiresAtMs: Date.now() + 5000,
    })
    expect(
      schema.resolveMemberPageRole(
        { workspaceId: ws, memberId: reader, pageId: 'p9' },
        { nowMs: Date.now() + 10_000 },
      ),
    ).toMatchObject({ source: 'workspace' })
  })
})

describe('share links', () => {
  it('returns the token once, stores only its hash, resolves it, and revokes it', async () => {
    const { ws, add } = makeWorkspace()
    const admin = add('adm5', 'admin')
    const made = await json(
      await L.POST(
        send('/api/access/links', 'POST', {
          workspaceId: ws,
          viewerMemberId: admin,
          pageId: 'p1',
          role: 'commenter',
          expiry: '1d',
          pageTitle: 'Plan',
        }),
      ),
    )
    expect(made.token.length).toBeGreaterThanOrEqual(43)
    expect(made.link.role).toBe('commenter')
    const rows = db
      .select()
      .from(schema.accessLinks)
      .all()
      .filter((r) => r.workspaceId === ws)
    expect(rows).toHaveLength(1)
    expect(JSON.stringify(rows)).not.toContain(made.token)
    expect(await schema.resolveAccessLinkToken(made.token)).toMatchObject({
      active: true,
      role: 'commenter',
      pageId: 'p1',
    })
    expect(await schema.resolveAccessLinkToken('not-a-token')).toEqual({ active: false })
    expect(
      await schema.resolveAccessLinkToken(made.token, { nowMs: Date.now() + 2 * 86_400_000 }),
    ).toEqual({ active: false })
    const list = await json(
      await L.GET(Req(`/api/access/links?workspaceId=${ws}&viewerMemberId=${admin}&pageId=p1`)),
    )
    expect(list.links).toHaveLength(1)
    expect(JSON.stringify(list)).not.toContain(made.token)
    const del = await json(
      await L.DELETE(
        send(
          `/api/access/links?workspaceId=${ws}&viewerMemberId=${admin}&linkId=${made.link.id}`,
          'DELETE',
          undefined,
        ),
      ),
    )
    expect(del.revoked).toBe(true)
    expect(await schema.resolveAccessLinkToken(made.token)).toEqual({ active: false })
    const actions = db
      .select()
      .from(schema.workspaceAuditLog)
      .all()
      .filter((r) => r.workspaceId === ws)
      .map((r) => r.action)
    expect(actions).toEqual(expect.arrayContaining(['link.created', 'link.revoked']))
  })

  it('never carries editor, and needs the sharing capability', async () => {
    const { ws, add } = makeWorkspace()
    const admin = add('adm6', 'admin')
    const viewer = add('vw2', 'viewer')
    const bad = await L.POST(
      send('/api/access/links', 'POST', {
        workspaceId: ws,
        viewerMemberId: admin,
        pageId: 'p1',
        role: 'editor',
      }),
    )
    expect(bad.status).toBeGreaterThanOrEqual(400)
    const no = await L.POST(
      send('/api/access/links', 'POST', { workspaceId: ws, viewerMemberId: viewer, pageId: 'p1' }),
    )
    expect(no.status).toBe(403)
    const empty = await json(
      await L.GET(Req(`/api/access/links?workspaceId=${ws}&viewerMemberId=${viewer}&pageId=p1`)),
    )
    expect(empty.links).toEqual([])
  })
})

describe('member removal (PRM-104 rule 2)', () => {
  it("deletes the person's grants in the same transaction and leaves them no access", async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const admin = add('adm7', 'admin')
    const guest = add('gst', 'viewer')
    await grant(ws, admin, { principalId: guest, role: 'editor', pageId: 'pg' })
    expect(
      schema.resolveMemberPageRole({ workspaceId: ws, memberId: guest, pageId: 'pg' }),
    ).toMatchObject({ role: 'editor' })
    schema.removeMember({ workspaceId: ws, actorId: ownerId, memberId: guest, branch: 'archive' })
    expect(schema.listPageAccessGrants(ws, 'pg')).toEqual([])
    expect(
      schema.resolveMemberPageRole({ workspaceId: ws, memberId: guest, pageId: 'pg' }),
    ).toMatchObject({ role: null, source: 'none' })
    const audit = db
      .select()
      .from(schema.workspaceAuditLog)
      .all()
      .filter((r) => r.workspaceId === ws)
    expect(audit.some((r) => r.action === 'member.removed' && r.target === guest)).toBe(true)
  })
})
