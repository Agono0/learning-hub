/**
 * Audit trail API (PRM-039, PRM-043, PRM-045, PRM-046, PRM-047): verify, retention, saved
 * filters, the summary banner and the self views. Real handlers over a temp SQLite file, with
 * the owner's credentials on every request.
 */
import { type Body } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-audit-trail-api-')), 'audit.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const Req = (u: string, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const post = (u: string, body: unknown) =>
  Req(url(u), {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })

type Handlers = {
  verify: typeof import('@/server/handlers/admin/audit/verify/route')
  retention: typeof import('@/server/handlers/admin/audit/retention/route')
  filters: typeof import('@/server/handlers/admin/audit/filters/route')
  summary: typeof import('@/server/handlers/admin/audit/summary/route')
  meAudit: typeof import('@/server/handlers/me/audit/route')
  meReads: typeof import('@/server/handlers/me/reads/route')
  exportRoute: typeof import('@/server/handlers/admin/audit/export/route')
}
let H: Handlers
let schema: typeof import('@learning-hub/db')
let db: import('@learning-hub/db').LearningHubDB

beforeAll(async () => {
  H = {
    verify: await import('@/server/handlers/admin/audit/verify/route'),
    retention: await import('@/server/handlers/admin/audit/retention/route'),
    filters: await import('@/server/handlers/admin/audit/filters/route'),
    summary: await import('@/server/handlers/admin/audit/summary/route'),
    meAudit: await import('@/server/handlers/me/audit/route'),
    meReads: await import('@/server/handlers/me/reads/route'),
    exportRoute: await import('@/server/handlers/admin/audit/export/route'),
  }
  schema = await import('@learning-hub/db')
  db = schema.getDb()
})

let seq = 0
function makeWorkspace() {
  seq += 1
  const created = schema.createWorkspace({
    name: `Trail API ${seq}`,
    slug: `trail-api-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: `u-trail-api-${seq}`,
    creatorEmail: 'owner@trail-api.com',
    creatorLanguage: 'en',
  })
  const ws = created.workspaceId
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
        email: `${handle}@trail-api.com`,
        displayName: handle,
        role,
        state: 'active',
      })
      .run()
    return id
  }
  return { ws, ownerId, add }
}
const json = async (res: Response) => (await res.json()) as Body

describe('credentials', () => {
  it('refuses every new route without a principal', async () => {
    const bare = (u: string, init?: RequestInit) => new Request(url(u), init)
    const q = '?workspaceId=w&viewerMemberId=m&memberId=m'
    const results = await Promise.all([
      H.verify.POST(bare('/api/admin/audit/verify', { method: 'POST', body: '{}' })),
      H.retention.GET(bare(`/api/admin/audit/retention${q}`)),
      H.retention.POST(bare('/api/admin/audit/retention', { method: 'POST', body: '{}' })),
      H.filters.GET(bare(`/api/admin/audit/filters${q}`)),
      H.summary.GET(bare(`/api/admin/audit/summary${q}`)),
      H.meAudit.GET(bare(`/api/me/audit${q}`)),
      H.meReads.GET(bare(`/api/me/reads${q}`)),
    ])
    expect(results.map((r) => r.status)).toEqual([401, 401, 401, 401, 401, 401, 401])
  })
})

describe('POST /api/admin/audit/verify', () => {
  it('verifies a fresh log, and says what the check is and is not', async () => {
    const { ws, ownerId } = makeWorkspace()
    const body = await json(
      await H.verify.POST(
        post('/api/admin/audit/verify', { workspaceId: ws, viewerMemberId: ownerId }),
      ),
    )
    expect(body).toMatchObject({
      ok: true,
      capped: false,
      cap: 50000,
      firstBreak: null,
      note: 'tamper_evidence_only',
    })
    expect(body.checked).toBeGreaterThan(0)
    const sum = await json(
      await H.summary.GET(
        Req(url(`/api/admin/audit/summary?workspaceId=${ws}&viewerMemberId=${ownerId}`)),
      ),
    )
    expect(sum.lastVerify).toMatchObject({ ok: true })
    expect(sum.retentionDays).toBe(90)
    expect(sum.denials).toMatchObject({ count: 0 })
  })

  it('needs audit.read: an editor is refused with 403', async () => {
    const { ws, add } = makeWorkspace()
    const ed = add('ed', 'editor')
    const res = await H.verify.POST(
      post('/api/admin/audit/verify', { workspaceId: ws, viewerMemberId: ed }),
    )
    expect(res.status).toBe(403)
  })
})

describe('retention', () => {
  it('reads the window and bounds, and only a settings editor can run it', async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const admin = add('adm', 'admin')
    const viewer = add('vw', 'viewer')
    const state = await json(
      await H.retention.GET(
        Req(url(`/api/admin/audit/retention?workspaceId=${ws}&viewerMemberId=${ownerId}`)),
      ),
    )
    expect(state).toEqual({ days: 90, default: 90, min: 30, max: 730 })
    const run = await json(
      await H.retention.POST(
        post('/api/admin/audit/retention', { workspaceId: ws, viewerMemberId: admin }),
      ),
    )
    expect(run).toMatchObject({ deleted: 0, days: 90 })
    const denied = await H.retention.POST(
      post('/api/admin/audit/retention', { workspaceId: ws, viewerMemberId: viewer }),
    )
    expect(denied.status).toBe(403)
  })
})

describe('saved filters', () => {
  it('saves a named query per member, lists it back and deletes it', async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const admin = add('adm2', 'admin')
    const saved = await json(
      await H.filters.POST(
        post('/api/admin/audit/filters', {
          workspaceId: ws,
          viewerMemberId: ownerId,
          name: 'Removals',
          filter: { actions: ['member.removed'], junk: 1 },
        }),
      ),
    )
    expect(saved.filter).toEqual({ actions: ['member.removed'] })
    const mine = await json(
      await H.filters.GET(
        Req(url(`/api/admin/audit/filters?workspaceId=${ws}&viewerMemberId=${ownerId}`)),
      ),
    )
    expect(mine.filters).toHaveLength(1)
    const theirs = await json(
      await H.filters.GET(
        Req(url(`/api/admin/audit/filters?workspaceId=${ws}&viewerMemberId=${admin}`)),
      ),
    )
    expect(theirs.filters).toHaveLength(0)
    const del = await json(
      await H.filters.DELETE(
        Req(
          url(
            `/api/admin/audit/filters?workspaceId=${ws}&viewerMemberId=${ownerId}&id=${saved.id}`,
          ),
          { method: 'DELETE' },
        ),
      ),
    )
    expect(del.removed).toBe(true)
  })
  it('refuses a member without audit.read', async () => {
    const { ws, add } = makeWorkspace()
    const ed = add('ed3', 'editor')
    const res = await H.filters.GET(
      Req(url(`/api/admin/audit/filters?workspaceId=${ws}&viewerMemberId=${ed}`)),
    )
    expect(res.status).toBe(403)
  })
})

describe('denied export (PRM-047)', () => {
  it('records one sampled denied event, then a banner after five attempts', async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const ed = add('ed4', 'editor')
    for (let i = 0; i < 6; i += 1) {
      const res = await H.exportRoute.GET(
        Req(url(`/api/admin/audit/export?workspaceId=${ws}&viewerMemberId=${ed}&format=csv`)),
      )
      expect(res.status).toBeGreaterThanOrEqual(400)
    }
    const log = db
      .select()
      .from(schema.workspaceAuditLog)
      .all()
      .filter((r) => r.workspaceId === ws)
    expect(log.filter((r) => r.action === 'denied')).toHaveLength(1)
    expect(log.filter((r) => r.action === 'denials.repeated')).toHaveLength(1)
    const denied = log.find((r) => r.action === 'denied')!
    expect(denied).toMatchObject({ actor: ed, capabilityId: 'audit.read' })
    const sum = await json(
      await H.summary.GET(
        Req(url(`/api/admin/audit/summary?workspaceId=${ws}&viewerMemberId=${ownerId}`)),
      ),
    )
    expect(sum.denials).toMatchObject({ count: 1, capabilities: ['audit.read'] })
  })
})

describe('self views', () => {
  it('shows a member only their own events, even an admin on the self route, with no client details', async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const me = add('me', 'editor')
    schema.appendAuditEvent(db, {
      workspaceId: ws,
      actor: me,
      action: 'invite.created',
      target: 'i1',
    })
    schema.appendAuditEvent(db, {
      workspaceId: ws,
      actor: 'someone',
      action: 'invite.created',
      target: 'i2',
    })
    const mine = await json(
      await H.meAudit.GET(Req(url(`/api/me/audit?workspaceId=${ws}&memberId=${me}`))),
    )
    expect(mine.rows.map((r: { target: string }) => r.target)).toEqual(['i1'])
    expect(mine.canReadAll).toBe(false)
    const ownerSelf = await json(
      await H.meAudit.GET(Req(url(`/api/me/audit?workspaceId=${ws}&memberId=${ownerId}`))),
    )
    expect(ownerSelf.canReadAll).toBe(false)
    expect(
      ownerSelf.rows.every(
        (r: { actor: string; target: string }) => r.actor === ownerId || r.target === ownerId,
      ),
    ).toBe(true)
    for (const r of [...mine.rows, ...ownerSelf.rows]) {
      expect(r).not.toHaveProperty('clientMeta')
      expect(r).not.toHaveProperty('prevHash')
    }
    const ghost = await json(
      await H.meAudit.GET(Req(url(`/api/me/audit?workspaceId=${ws}&memberId=ghost`))),
    )
    expect(ghost.rows).toEqual([])
  })

  it("lists only the member's own page reads, and only while read auditing is on", async () => {
    const { ws, ownerId, add } = makeWorkspace()
    const me = add('reader', 'viewer')
    expect(schema.recordPageRead({ workspaceId: ws, principalId: me, pageId: 'p1' })).toBe(false)
    expect(() =>
      schema.setWorkspaceSetting({
        workspaceId: ws,
        actorId: add('adm5', 'admin'),
        key: 'auditReads',
        value: true,
      }),
    ).toThrow(/owner/)
    schema.setWorkspaceSetting({
      workspaceId: ws,
      actorId: ownerId,
      key: 'auditReads',
      value: true,
    })
    expect(schema.recordPageRead({ workspaceId: ws, principalId: me, pageId: 'p1' })).toBe(true)
    expect(
      schema.recordPageRead({ workspaceId: ws, principalId: me, pageId: 'p2', anonymous: true }),
    ).toBe(false)
    schema.recordPageRead({ workspaceId: ws, principalId: ownerId, pageId: 'p3' })
    const reads = await json(
      await H.meReads.GET(Req(url(`/api/me/reads?workspaceId=${ws}&memberId=${me}`))),
    )
    expect(reads.reads.map((r: { pageId: string }) => r.pageId)).toEqual(['p1'])
    const log = db
      .select()
      .from(schema.workspaceAuditLog)
      .all()
      .filter((r) => r.workspaceId === ws)
    expect(log.some((r) => r.action === 'audit.reads_enabled')).toBe(true)
    const stored = log.find((r) => r.action === 'page.read')!
    expect(stored.newValue).toBeNull()
    expect(stored.clientMetaJson).toBeNull()
  })
})
