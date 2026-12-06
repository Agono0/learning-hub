/** Lane L7: roster and audit exports through the route handlers (spec 15.42, 15.89, 15.94). */
import { type RouteModules, routes } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-export-')), 'db.sqlite')
let H: RouteModules
let wsId = ''
let ownerId = ''
let editorId = ''
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const range = { from: '2026-01-01', to: '2026-12-31' }

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  H = routes({
    ctx: await import('@/server/handlers/admin/export-context/route'),
    roster: await import('@/server/handlers/admin/members-export/route'),
    audit: await import('@/server/handlers/admin/audit-export/route'),
  })
  const created = db.createWorkspace({
    name: 'Export Team',
    slug: 'export-team',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@export.test',
    creatorLanguage: 'en',
  })
  wsId = created.workspaceId
  const owner = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === wsId)!
  ownerId = owner.id
  editorId = 'm-editor'
  db.getDb()
    .insert(db.workspaceMembers)
    .values({
      id: editorId,
      workspaceId: wsId,
      email: 'ed@export.test',
      displayName: 'Ed',
      role: 'editor',
      state: 'active',
      // A member with no actor cannot act, so the export picker (which lists only members who can)
      // would not offer this row; the editor is a person who has paired a device.
      actorId: 'u-editor',
    })
    .run()
})

it('lists the picker context with only id, name and role per member', async () => {
  const { workspaces } = await (await H.ctx.GET(req('admin/export-context'))).json()
  const w = workspaces.find((x: { id: string }) => x.id === wsId)
  expect(w.name).toBe('Export Team')
  expect(w.members.map((m: { role: string }) => m.role).sort()).toEqual(['editor', 'owner'])
  expect(Object.keys(w.members[0]).sort()).toEqual(['displayName', 'id', 'role'])
})

it('downloads the roster as CSV for the owner and own-row only for an editor', async () => {
  const res = await H.roster.GET(req(`admin/members-export?workspaceId=${wsId}&actorId=${ownerId}`))
  expect(res.headers.get('content-type')).toContain('text/csv')
  expect(res.headers.get('content-disposition')).toContain('members.csv')
  const text = await res.text()
  expect(text).toContain('ed@export.test')
  expect(text).toContain('owner@export.test')
  // A member row with no actor id cannot be assumed by the session: 403 at the route.
  const asEditor = await H.roster.GET(
    req(`admin/members-export?workspaceId=${wsId}&actorId=${editorId}`),
  )
  expect(asEditor.status).toBe(403)
  // The own-row rule for an editor lives in the service.
  const { exportRoster } = await import('@learning-hub/db')
  const own = exportRoster(wsId, editorId).csv
  expect(own).toContain('ed@export.test')
  expect(own).not.toContain('owner@export.test')
})

it('exports the audit log for the owner, refuses an editor with 403', async () => {
  const ok = await H.audit.POST(
    req('admin/audit-export', 'POST', { workspaceId: wsId, actorId: ownerId, ...range }),
  )
  expect(ok.status).toBe(200)
  expect(await ok.text()).toContain('workspace.created')
  const no = await H.audit.POST(
    req('admin/audit-export', 'POST', { workspaceId: wsId, actorId: editorId, ...range }),
  )
  expect(no.status).toBe(403)
  // The editor's row has no actor id, so the route refuses before the service; the service's own
  // not-owner rule still holds.
  const { exportAuditLog } = await import('@learning-hub/db')
  expect(() => exportAuditLog(wsId, editorId, range)).toThrowError(/owner/i)
})

it('refuses a range over a year with a code', async () => {
  const res = await H.audit.POST(
    req('admin/audit-export', 'POST', {
      workspaceId: wsId,
      actorId: ownerId,
      from: '2020-01-01',
      to: '2026-01-01',
    }),
  )
  expect(res.status).toBe(422)
  expect((await res.json()).detail.code).toBe('range_too_long')
})

it('encrypts on request: an envelope that opens only with the password', async () => {
  const { unwrapExport } = await import('@learning-hub/core/admin-export')
  const res = await H.audit.POST(
    req('admin/audit-export', 'POST', {
      workspaceId: wsId,
      actorId: ownerId,
      ...range,
      password: 'a-long-password',
    }),
  )
  expect(res.headers.get('content-disposition')).toContain('.csv.enc.json')
  const envelope = await res.json()
  expect(JSON.stringify(envelope)).not.toContain('workspace.created')
  expect(await unwrapExport(envelope, 'a-long-password')).toContain('workspace.created')
  await expect(unwrapExport(envelope, 'another-password')).rejects.toThrow(
    'Wrong password or damaged file.',
  )
}, 20_000)

it('refuses a short password and lists past exports', async () => {
  const bad = await H.audit.POST(
    req('admin/audit-export', 'POST', {
      workspaceId: wsId,
      actorId: ownerId,
      ...range,
      password: 'short',
    }),
  )
  expect(bad.status).toBe(422)
  expect((await bad.json()).detail.code).toBe('password_too_short')
  const { exports } = await (
    await H.audit.GET(req(`admin/audit-export?workspaceId=${wsId}`))
  ).json()
  expect(exports.length).toBeGreaterThanOrEqual(2)
  expect(exports[0].range).toMatchObject({ from: '2026-01-01', to: '2026-12-31' })
})

describe('the export context picker', () => {
  it('gives a plain member nothing back', async () => {
    const db = await import('@learning-hub/db')
    const core = await import('@learning-hub/core')
    const token = core.generateSessionToken()
    const now = new Date().toISOString()
    // A real session for a member of the workspace, so the refusal is the route's and not the
    // session layer's.
    db.getRawDb()
      .prepare(
        `INSERT INTO user_sessions (id, actor_id, kind, device_label, created_at, last_seen_at, absolute_expires_at, revoked_at, persistent, token_hash)
         VALUES (?, ?, 'browser', 'x', ?, ?, '2999-01-01T00:00:00.000Z', NULL, 0, ?)`,
      )
      .run('sess-ctx-member', 'actor-ctx-member', now, now, core.hashSessionToken(token))
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: 'ctx-member-1',
        workspaceId: wsId,
        email: 'ctx@export.test',
        displayName: 'ctx',
        role: 'admin',
        actorId: 'actor-ctx-member',
        state: 'active',
      })
      .run()
    const res = await H.ctx.GET(
      new Request('http://localhost/api/admin/export-context', {
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'not_owner' })
  })

  it('refuses a key, because no scope in the catalog stands for members.read', async () => {
    const db = await import('@learning-hub/db')
    const key = db.apiKeysRepo.createApiKey({
      workspaceId: wsId,
      principalId: db.getOwnerActorId()!,
      label: 'export-context',
      scopes: ['page:read'],
    }).value
    const res = await H.ctx.GET(
      new Request('http://localhost/api/admin/export-context', {
        headers: { authorization: `Bearer ${key}`, host: 'localhost' },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})
