/**
 * Audit read and export API (PRM-040, PRM-041, PRM-045, PRM-046): the workspace picker, one
 * page with filters and keyset paging, the guest empty answer, and the CSV export that is
 * itself audited.
 *
 * Same pattern as workspace-admin-api.test.ts: real handlers over a temp SQLite file.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-ws-audit-api-')), 'audit.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
/** An ISO time `n` hours before now, so rows sit inside the default retention window. */
const hoursAgo = (n: number) => new Date(Date.now() - n * 3_600_000).toISOString()

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  members: typeof import('@/server/handlers/admin/members/route')
  audit: typeof import('@/server/handlers/admin/audit/route')
  auditExport: typeof import('@/server/handlers/admin/audit/export/route')
  adminWorkspaces: typeof import('@/server/handlers/admin/workspaces/route')
}

let H: Handlers
let db: import('@learning-hub/db').LearningHubDB
let schema: typeof import('@learning-hub/db')

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    members: await import('@/server/handlers/admin/members/route'),
    audit: await import('@/server/handlers/admin/audit/route'),
    auditExport: await import('@/server/handlers/admin/audit/export/route'),
    adminWorkspaces: await import('@/server/handlers/admin/workspaces/route'),
  }
  const mod = await import('@learning-hub/db')
  schema = mod
  db = mod.getDb()
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

let seq = 0
/**
 * `selfRole` is the seat the requests act as: the audit routes read the caller's own member row, so
 * the session's actor id needs one here. `null` means the caller has no seat in this workspace.
 */
async function makeWorkspace(opts: { selfRole?: string | null } = {}) {
  seq += 1
  // Direct repo call: the route pins the creator to the verified owner (and rate-limits them).
  const created = schema.createWorkspace({
    name: `Audit ${seq}`,
    slug: `audit-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-audit-${seq}`,
    creatorEmail: 'owner@audit.com',
    creatorLanguage: 'en',
  })
  const res = Response.json(created, { status: 201 })
  expect(res.status).toBe(201)
  const body = await readJson(res)
  const members = await readJson(
    await H.members.GET(Req(url(`/api/admin/members?workspaceId=${body.workspaceId}`))),
  )
  const owner = (members.members as { id: string; role: string }[]).find((m) => m.role === 'owner')!
  const selfRole = opts.selfRole === undefined ? 'admin' : opts.selfRole
  let selfId: string | null = null
  if (selfRole !== null) {
    selfId = `self-${body.workspaceId}`
    db.insert(schema.workspaceMembers)
      .values({
        id: selfId,
        workspaceId: body.workspaceId as string,
        actorId: schema.getOwnerActorId({ db })!,
        email: 'self@audit.com',
        displayName: 'self',
        role: selfRole,
        state: 'active',
      })
      .run()
  }
  const add = (handle: string, role: string) => {
    const id = `${handle}-${body.workspaceId}`
    db.insert(schema.workspaceMembers)
      .values({
        id,
        workspaceId: body.workspaceId as string,
        email: `${handle}@audit.com`,
        displayName: handle,
        role,
        state: 'active',
      })
      .run()
    return id
  }
  const log = (actor: string, action: string, target: string, at: string, n?: unknown) =>
    db
      .insert(schema.workspaceAuditLog)
      .values({
        workspaceId: body.workspaceId as string,
        actor,
        action,
        target,
        oldValue: null,
        newValue: n ?? null,
        at,
      })
      .run()
  return { workspaceId: body.workspaceId as string, ownerId: owner.id, selfId, add, log }
}

const page = (q: string) => H.audit.GET(Req(url(`/api/admin/audit?${q}`)))

describe('GET /api/admin/workspaces', () => {
  it('lists workspaces by name', async () => {
    const { workspaceId } = await makeWorkspace()
    const body = await readJson(await H.adminWorkspaces.GET(Req(url('/api/admin/workspaces'))))
    const found = (body.workspaces as { id: string; name: string; slug: string }[]).find(
      (w) => w.id === workspaceId,
    )
    expect(found).toBeTruthy()
    expect(Object.keys(found!).sort()).toEqual(['id', 'name', 'slug'])
  })

  it('gives a plain member nothing back', async () => {
    const { workspaceId } = await makeWorkspace()
    const core = await import('@learning-hub/core')
    const token = core.generateSessionToken()
    const now = new Date().toISOString()
    // A real session for a member of that workspace, with a role that holds no audit.read.
    schema
      .getRawDb()
      .prepare(
        `INSERT INTO user_sessions (id, actor_id, kind, device_label, created_at, last_seen_at, absolute_expires_at, revoked_at, persistent, token_hash)
         VALUES (?, ?, 'browser', 'x', ?, ?, '2999-01-01T00:00:00.000Z', NULL, 0, ?)`,
      )
      .run('sess-plain-member', 'actor-plain-member', now, now, core.hashSessionToken(token))
    db.insert(schema.workspaceMembers)
      .values({
        id: 'plain-member-1',
        workspaceId,
        email: 'plain@audit.com',
        displayName: 'plain',
        role: 'viewer',
        actorId: 'actor-plain-member',
        state: 'active',
      })
      .run()
    const res = await H.adminWorkspaces.GET(
      new Request(url('/api/admin/workspaces'), {
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
    expect(await readJson(res)).toMatchObject({ code: 'not_owner' })
  })

  it('refuses a key, because no scope in the catalog stands for audit.read', async () => {
    const { workspaceId } = await makeWorkspace()
    const key = schema.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: schema.getOwnerActorId()!,
      label: 'picker',
      scopes: ['page:read'],
    }).value
    const res = await H.adminWorkspaces.GET(
      new Request(url('/api/admin/workspaces'), {
        headers: { authorization: `Bearer ${key}`, host: 'localhost' },
      }),
    )
    expect(res.status).toBe(403)
    expect(await readJson(res)).toMatchObject({ code: 'capability_missing' })
  })
})

describe('GET /api/admin/audit', () => {
  it('returns the log newest first to the owner, with the page limits', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    log('a', 'invite.created', 'i1', hoursAgo(3))
    log('a', 'member.removed', 'm1', hoursAgo(2))
    const body = await readJson(await page(`workspaceId=${workspaceId}&viewerMemberId=${ownerId}`))
    const rows = body.rows as { action: string; at: string }[]
    const times = rows.map((r) => r.at)
    expect([...times].sort().reverse()).toEqual(times)
    expect(rows.map((r) => r.action)).toEqual(
      expect.arrayContaining(['invite.created', 'member.removed', 'workspace.created']),
    )
    expect(body.canReadAll).toBe(true)
    expect(body.page).toEqual({ default: 50, max: 200 })
    expect((body.retention as { default: number }).default).toBe(90)
  })

  it('combines actor and action filters', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    log('a', 'invite.created', 'i1', hoursAgo(3))
    log('b', 'invite.created', 'i2', hoursAgo(2))
    log('a', 'member.removed', 'm1', hoursAgo(1))
    const body = await readJson(
      await page(
        `workspaceId=${workspaceId}&viewerMemberId=${ownerId}&actors=a&actions=invite.created`,
      ),
    )
    expect((body.rows as { target: string }[]).map((r) => r.target)).toEqual(['i1'])
  })

  it('gives a guest an empty page, not a refusal', async () => {
    // No seat for the session's actor: the query names a member, and the caller still sees nothing.
    const { workspaceId } = await makeWorkspace({ selfRole: null })
    const res = await page(`workspaceId=${workspaceId}&viewerMemberId=not-a-member`)
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.rows).toEqual([])
    expect(body.canReadAll).toBe(false)
  })

  it('refuses a key, because no scope in the catalog stands for audit.read', async () => {
    // The key is pinned to this workspace and its scopes are one page read. Its reach here was
    // resolved from the key OWNER's member row, so it read every row of the log with the client
    // metadata that row carries (#2996).
    const { workspaceId, log } = await makeWorkspace()
    log('a', 'invite.created', 'i1', hoursAgo(2))
    const key = schema.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: schema.getOwnerActorId()!,
      label: 'log reader',
      scopes: ['page:read'],
    }).value
    const res = await H.audit.GET(
      new Request(url(`/api/admin/audit?workspaceId=${workspaceId}`), {
        headers: { authorization: `Bearer ${key}`, host: 'localhost' },
      }),
    )
    expect(res.status).toBe(403)
    expect(await readJson(res)).toMatchObject({ code: 'capability_missing' })
  })

  it('refuses a member who names another seat in the query', async () => {
    // `viewerMemberId` is a parameter, not an identity: a seat that holds no audit.read does not
    // read the log by naming the owner's member id.
    const { workspaceId, ownerId } = await makeWorkspace({ selfRole: null })
    const core = await import('@learning-hub/core')
    const token = core.generateSessionToken()
    const now = new Date().toISOString()
    schema
      .getRawDb()
      .prepare(
        `INSERT INTO user_sessions (id, actor_id, kind, device_label, created_at, last_seen_at, absolute_expires_at, revoked_at, persistent, token_hash)
         VALUES (?, ?, 'browser', 'x', ?, ?, '2999-01-01T00:00:00.000Z', NULL, 0, ?)`,
      )
      .run('sess-audit-viewer', 'actor-audit-viewer', now, now, core.hashSessionToken(token))
    db.insert(schema.workspaceMembers)
      .values({
        id: `viewer-${workspaceId}`,
        workspaceId,
        email: 'viewer@audit.com',
        displayName: 'viewer',
        role: 'viewer',
        actorId: 'actor-audit-viewer',
        state: 'active',
      })
      .run()
    const res = await H.audit.GET(
      new Request(url(`/api/admin/audit?workspaceId=${workspaceId}&viewerMemberId=${ownerId}`), {
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
    expect(await readJson(res)).toMatchObject({ code: 'not_owner' })
  })

  it('does not let a named member id widen or narrow the caller own reach', async () => {
    const { workspaceId, ownerId, add, log } = await makeWorkspace()
    const other = add('other', 'viewer')
    log('a', 'invite.created', 'i1', hoursAgo(2))
    const named = await readJson(await page(`workspaceId=${workspaceId}&viewerMemberId=${other}`))
    const own = await readJson(await page(`workspaceId=${workspaceId}&viewerMemberId=${ownerId}`))
    expect(named.canReadAll).toBe(own.canReadAll)
    expect((named.rows as unknown[]).length).toBe((own.rows as unknown[]).length)
  })

  it('pages by keyset so a new event does not shift the next page', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    for (let i = 1; i <= 4; i++) log('a', 'invite.created', `t${i}`, hoursAgo(10 - i))
    const first = await readJson(
      await page(`workspaceId=${workspaceId}&viewerMemberId=${ownerId}&limit=2`),
    )
    expect((first.rows as unknown[]).length).toBe(2)
    expect(first.nextCursor).toBeTruthy()
    log('a', 'invite.created', 'newest', hoursAgo(0))
    const second = await readJson(
      await page(
        `workspaceId=${workspaceId}&viewerMemberId=${ownerId}&limit=2&cursor=${encodeURIComponent(
          first.nextCursor as string,
        )}`,
      ),
    )
    expect((second.rows as { target: string }[]).map((r) => r.target)).not.toContain('newest')
  })

  it('clamps a range older than retention and says so', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    log('a', 'invite.created', 'old', '2025-01-01T10:00:00.000Z')
    const body = await readJson(
      await page(
        `workspaceId=${workspaceId}&viewerMemberId=${ownerId}&from=2024-01-01T00:00:00.000Z`,
      ),
    )
    expect(body.clamped).toBe(true)
    expect((body.rows as { target: string }[]).map((r) => r.target)).not.toContain('old')
  })

  it('rejects a missing workspace id', async () => {
    const res = await page('viewerMemberId=x')
    expect(res.status).toBe(400)
  })
})

describe('GET /api/admin/audit/export', () => {
  it('refuses a member without audit.read', async () => {
    // The seat the request acts as is an editor's, and no member it names can lend it audit.read.
    const { workspaceId, ownerId } = await makeWorkspace({ selfRole: 'editor' })
    const res = await H.auditExport.GET(
      Req(url(`/api/admin/audit/export?workspaceId=${workspaceId}&viewerMemberId=${ownerId}`)),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/audit\.read/)
  })

  it('downloads CSV with a BOM and audits the export', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    log('a', 'invite.created', 'i1', hoursAgo(2))
    const res = await H.auditExport.GET(
      Req(
        url(
          `/api/admin/audit/export?workspaceId=${workspaceId}&viewerMemberId=${ownerId}&format=csv`,
        ),
      ),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="audit-')
    // Response#text() drops a leading BOM, so the bytes are the honest check.
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('invite.created')
    expect(Number(res.headers.get('x-audit-rows'))).toBeGreaterThan(0)
    const after = await readJson(await page(`workspaceId=${workspaceId}&viewerMemberId=${ownerId}`))
    expect((after.rows as { action: string }[]).map((r) => r.action)).toContain('audit.exported')
  })

  it('downloads JSON with a schema version', async () => {
    const { workspaceId, ownerId, log } = await makeWorkspace()
    log('a', 'invite.created', 'i1', hoursAgo(2))
    const res = await H.auditExport.GET(
      Req(
        url(
          `/api/admin/audit/export?workspaceId=${workspaceId}&viewerMemberId=${ownerId}&format=json`,
        ),
      ),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = JSON.parse(await res.text())
    expect(body.schemaVersion).toBeTruthy()
    expect(Array.isArray(body.rows)).toBe(true)
  })
})
