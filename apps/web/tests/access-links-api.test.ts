/**
 * Share links (PRM-007 to PRM-011, PRM-107): the token, its hash at rest, resolution, expiry and
 * revocation, over the real handler with the owner's credentials.
 */
import { type Body } from './helpers/json'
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
const json = async (r: Response) => (await r.json()) as Body

let L: typeof import('@/server/handlers/access/links/route')
let schema: typeof import('@learning-hub/db')
let db: import('@learning-hub/db').LearningHubDB

beforeAll(async () => {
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

describe('credentials', () => {
  it('refuses the share-link route without a principal', async () => {
    const bare = (m: string) =>
      new Request(url('/api/access/links?workspaceId=w&viewerMemberId=m&pageId=p'), {
        method: m,
        body: m === 'POST' ? '{}' : undefined,
      })
    expect((await L.GET(bare('GET'))).status).toBe(401)
    expect((await L.POST(bare('POST'))).status).toBe(401)
    expect((await L.DELETE(bare('DELETE'))).status).toBe(401)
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
