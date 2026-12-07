/**
 * Share links (PRM-007 to PRM-011, PRM-107): the token, its hash at rest, resolution, expiry and
 * revocation, over the real handler with the owner's credentials.
 *
 * The handler acts as the signed-in person's own member row, so every workspace here gives the
 * session's actor id a seat. A request that names a different member is a claim the handler does
 * not read, and the last case checks that naming one lends the caller nothing.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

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
let P1 = ''

beforeAll(async () => {
  L = await import('@/server/handlers/access/links/route')
  schema = await import('@learning-hub/db')
  db = schema.getDb()
  // A link names a page that exists (a page that does not is a 404).
  P1 = schema.createStoredPage({
    workspaceId: schema.createPageWorkspace('Access pages').id,
    title: 'Linked page',
    markdown: 'x',
  }).id
})

let seq = 0
function makeWorkspace(opts: { selfRole?: string } = {}) {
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
  // The signed-in person's own seat. The handler reads the acting member from the principal, so
  // the session's actor id has to carry a row here for a share link to be made.
  const self = `self-${ws}`
  db.insert(schema.workspaceMembers)
    .values({
      id: self,
      workspaceId: ws,
      actorId: ownerActorId(),
      email: 'self@access.com',
      displayName: 'self',
      role: opts.selfRole ?? 'admin',
      state: 'active',
    })
    .run()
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
  return { ws, ownerId, self, add }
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
    const { ws, add, self } = makeWorkspace()
    const admin = add('adm5', 'admin')
    const made = await json(
      await L.POST(
        send('/api/access/links', 'POST', {
          workspaceId: ws,
          // A member the caller is not. The handler ignores it and acts as the signed-in person.
          viewerMemberId: admin,
          pageId: P1,
          role: 'commenter',
          expiry: '1d',
          pageTitle: 'Plan',
        }),
      ),
    )
    expect(made.token.length).toBeGreaterThanOrEqual(43)
    expect(made.link.role).toBe('commenter')
    expect(made.link.createdBy).toBe(self)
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
      pageId: P1,
    })
    expect(await schema.resolveAccessLinkToken('not-a-token')).toEqual({ active: false })
    expect(
      await schema.resolveAccessLinkToken(made.token, { nowMs: Date.now() + 2 * 86_400_000 }),
    ).toEqual({ active: false })
    const list = await json(
      await L.GET(Req(`/api/access/links?workspaceId=${ws}&viewerMemberId=${admin}&pageId=${P1}`)),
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
    const { ws, add } = makeWorkspace({ selfRole: 'viewer' })
    const admin = add('adm6', 'admin')
    const bad = await L.POST(
      send('/api/access/links', 'POST', {
        workspaceId: ws,
        pageId: P1,
        role: 'editor',
      }),
    )
    expect(bad.status).toBeGreaterThanOrEqual(400)
    // Naming a member who does hold the capability does not lend it to the caller.
    const no = await L.POST(
      send('/api/access/links', 'POST', { workspaceId: ws, viewerMemberId: admin, pageId: P1 }),
    )
    expect(no.status).toBe(403)
    const empty = await json(
      await L.GET(Req(`/api/access/links?workspaceId=${ws}&viewerMemberId=${admin}&pageId=${P1}`)),
    )
    expect(empty.links).toEqual([])
  })
})
