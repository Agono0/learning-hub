/**
 * Audit read and export (PRM-041, PRM-045, PRM-046) against a real database: who sees which
 * rows, filters, keyset paging, the retention clamp, and that an export is itself audited.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  createWorkspace,
  exportWorkspaceAudit,
  initDb,
  listWorkspaceAudit,
  listAuditableWorkspaces,
  queryWorkspaceAudit,
  resolveAuditViewer,
  workspaceAuditLog,
  workspaceMembers,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = Date.parse('2026-06-30T12:00:00.000Z')

function fixture() {
  const created = createWorkspace(
    {
      name: 'Audit Team',
      slug: `audit-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@audit.test',
      creatorLanguage: 'en',
    },
    { db, now: '2026-06-29T10:00:00.000Z' },
  )
  const ws = created.workspaceId
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === ws)!
  const add = (
    handle: string,
    role: string,
    state: 'active' | 'invited' | 'suspended' = 'active',
  ) => {
    // Member ids are unique across the database, so each fixture namespaces its handles.
    const id = `${handle}-${ws}`
    db.insert(workspaceMembers)
      .values({
        id,
        workspaceId: ws,
        email: `${handle}@audit.test`,
        displayName: handle,
        role,
        state,
      })
      .run()
    return id
  }
  const log = (
    actor: string,
    action: string,
    target: string,
    at: string,
    o?: unknown,
    n?: unknown,
  ) =>
    db
      .insert(workspaceAuditLog)
      .values({
        workspaceId: ws,
        actor,
        action,
        target,
        oldValue: o ?? null,
        newValue: n ?? null,
        at,
      })
      .run()
  return { ws, owner, add, log }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-audit-read-')), 'a.db') })
})

describe('viewer resolution', () => {
  it('lets admin and owner read the whole log and nobody else', () => {
    const { ws, owner, add } = fixture()
    const adm = add('adm', 'admin')
    const ed = add('ed', 'editor')
    const vw = add('vw', 'viewer')
    expect(resolveAuditViewer(ws, owner.id, { db }).canReadAll).toBe(true)
    expect(resolveAuditViewer(ws, adm, { db }).canReadAll).toBe(true)
    expect(resolveAuditViewer(ws, ed, { db }).canReadAll).toBe(false)
    expect(resolveAuditViewer(ws, vw, { db }).canReadAll).toBe(false)
  })
  it('treats an unknown, suspended or invited member as a guest', () => {
    const { ws, add } = fixture()
    const sus = add('sus', 'admin', 'suspended')
    const inv = add('inv', 'admin', 'invited')
    for (const id of ['nobody', sus, inv, '']) {
      expect(resolveAuditViewer(ws, id, { db })).toEqual({ memberId: null, canReadAll: false })
    }
    expect(resolveAuditViewer(ws, null, { db })).toEqual({ memberId: null, canReadAll: false })
  })
  it('does not honour a member id from another workspace', () => {
    const a = fixture()
    const b = fixture()
    expect(resolveAuditViewer(b.ws, a.owner.id, { db }).memberId).toBeNull()
  })
})

describe('query', () => {
  it('returns the full log newest first to an admin', () => {
    const { ws, owner, log } = fixture()
    log('x', 'invite.created', 'i1', '2026-06-20T10:00:00.000Z')
    log('y', 'member.removed', 'm1', '2026-06-21T10:00:00.000Z')
    const r = queryWorkspaceAudit({ workspaceId: ws, viewerMemberId: owner.id }, { db, nowMs: NOW })
    const times = r.rows.map((x) => x.at)
    expect([...times].sort().reverse()).toEqual(times)
    expect(r.rows.map((x) => x.action)).toEqual(
      expect.arrayContaining(['invite.created', 'member.removed', 'workspace.created']),
    )
    expect(r.canReadAll).toBe(true)
  })
  it('shows a member only rows where they are actor or target, and a guest nothing', () => {
    const { ws, add, log } = fixture()
    const me = add('me', 'editor')
    log(me, 'invite.created', 'i1', '2026-06-20T10:00:00.000Z')
    log('other', 'member.role.changed', me, '2026-06-21T10:00:00.000Z')
    log('other', 'invite.created', 'i2', '2026-06-22T10:00:00.000Z')
    const mine = queryWorkspaceAudit({ workspaceId: ws, viewerMemberId: me }, { db, nowMs: NOW })
    expect(mine.rows).toHaveLength(2)
    expect(mine.canReadAll).toBe(false)
    const guest = queryWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: 'ghost' },
      { db, nowMs: NOW },
    )
    expect(guest.rows).toEqual([])
    expect(guest.empty).toBe('none_in_range')
  })
  it('combines filters and tells filters-exclude from nothing-in-range', () => {
    const { ws, owner, log } = fixture()
    log('a', 'invite.created', 'i1', '2026-06-20T10:00:00.000Z')
    log('b', 'invite.created', 'i2', '2026-06-21T10:00:00.000Z')
    const hit = queryWorkspaceAudit(
      {
        workspaceId: ws,
        viewerMemberId: owner.id,
        filter: { actors: ['a'], actions: ['invite.created'] },
      },
      { db, nowMs: NOW },
    )
    expect(hit.rows.map((r) => r.target)).toEqual(['i1'])
    const none = queryWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, filter: { actors: ['zzz'] } },
      { db, nowMs: NOW },
    )
    expect(none.rows).toEqual([])
    expect(none.empty).toBe('filters_exclude')
  })
  it('clamps a range older than retention and reports it', () => {
    const { ws, owner, log } = fixture()
    log('a', 'invite.created', 'old', '2025-01-01T10:00:00.000Z')
    const r = queryWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, filter: { from: '2024-01-01T00:00:00Z' } },
      { db, nowMs: NOW },
    )
    expect(r.clamped).toBe(true)
    expect(r.rows.map((x) => x.target)).not.toContain('old')
  })
  it('pages by keyset and a new event does not shift the next page', () => {
    const { ws, owner, log } = fixture()
    for (let i = 1; i <= 5; i++) log('a', 'invite.created', `t${i}`, `2026-06-2${i}T10:00:00.000Z`)
    const p1 = queryWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, limit: 2 },
      { db, nowMs: NOW },
    )
    expect(p1.rows).toHaveLength(2)
    expect(p1.nextCursor).not.toBeNull()
    log('a', 'invite.created', 'newest', '2026-06-29T11:00:00.000Z')
    const p2 = queryWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, limit: 2, cursor: p1.nextCursor! },
      { db, nowMs: NOW },
    )
    const seen = new Set(p1.rows.map((r) => r.id))
    for (const r of p2.rows) expect(seen.has(r.id)).toBe(false)
    expect(p2.rows.map((r) => r.target)).not.toContain('newest')
  })
  it("never returns another workspace's rows", () => {
    const a = fixture()
    const b = fixture()
    b.log('z', 'invite.created', 'secret-b', '2026-06-20T10:00:00.000Z')
    const r = queryWorkspaceAudit(
      { workspaceId: a.ws, viewerMemberId: a.owner.id },
      { db, nowMs: NOW },
    )
    expect(r.rows.map((x) => x.target)).not.toContain('secret-b')
  })
  it('returns empty for an inverted range', () => {
    const { ws, owner } = fixture()
    const r = queryWorkspaceAudit(
      {
        workspaceId: ws,
        viewerMemberId: owner.id,
        filter: { from: '2026-06-20T00:00:00Z', to: '2026-06-01T00:00:00Z' },
      },
      { db, nowMs: NOW },
    )
    expect(r.rows).toEqual([])
  })
})

describe('export', () => {
  it('refuses a member without audit.read and writes no export, only the denied event (PRM-047)', () => {
    const { ws, add } = fixture()
    const ed = add('ed', 'editor')
    const before = listWorkspaceAudit(ws, { db }).length
    expect(() =>
      exportWorkspaceAudit(
        { workspaceId: ws, viewerMemberId: ed, format: 'csv' },
        { db, nowMs: NOW },
      ),
    ).toThrow(/audit\.read/)
    const after = listWorkspaceAudit(ws, { db })
    expect(after.length).toBe(before + 1)
    expect(after.filter((r) => r.action === 'audit.exported')).toHaveLength(0)
    expect(after.filter((r) => r.action === 'denied')).toHaveLength(1)
  })
  it('refuses a guest', () => {
    const { ws } = fixture()
    expect(() =>
      exportWorkspaceAudit(
        { workspaceId: ws, viewerMemberId: 'ghost', format: 'json' },
        { db, nowMs: NOW },
      ),
    ).toThrow()
  })
  it('exports CSV with a BOM, audits the export itself, and keeps it in the next export', () => {
    const { ws, owner, log } = fixture()
    log('a', 'invite.created', 'i1', '2026-06-20T10:00:00.000Z')
    const first = exportWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, format: 'csv' },
      { db, nowMs: NOW },
    )
    expect(first.body.startsWith('\uFEFF')).toBe(true)
    expect(first.contentType).toContain('text/csv')
    const audit = listWorkspaceAudit(ws, { db })
    const exp = audit.find((r) => r.action === 'audit.exported')!
    expect(exp.actor).toBe(owner.id)
    expect(exp.newValue).toMatchObject({ format: 'csv', rows: first.rows })
    const second = exportWorkspaceAudit(
      { workspaceId: ws, viewerMemberId: owner.id, format: 'json' },
      { db, nowMs: NOW + 1000 },
    )
    expect(JSON.parse(second.body).rows.map((r: { action: string }) => r.action)).toContain(
      'audit.exported',
    )
  })
})

describe('the workspace picker', () => {
  it('gives the owner every live workspace, by name, with id and slug only', () => {
    const { ws } = fixture()
    const list = listAuditableWorkspaces({ actorId: 'actor-install-owner', isOwner: true }, { db })
    expect(list.length).toBeGreaterThan(0)
    expect(Object.keys(list[0]!).sort()).toEqual(['id', 'name', 'slug'])
    expect(list.map((w) => w.id)).toContain(ws)
    const names = list.map((w) => w.name)
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names)
  })

  it('gives a member only the workspaces where their role holds audit.read', () => {
    const { ws } = fixture()
    const seat = (id: string, role: string, actorId: string) =>
      db
        .insert(workspaceMembers)
        .values({
          id: `${id}-${ws}`,
          workspaceId: ws,
          email: `${id}@audit.test`,
          displayName: id,
          role,
          actorId,
          state: 'active',
        })
        .run()
    seat('picker-auditor', 'admin', 'actor-picker-auditor')
    seat('picker-plain', 'viewer', 'actor-picker-plain')

    const auditor = listAuditableWorkspaces(
      { actorId: 'actor-picker-auditor', isOwner: false },
      { db },
    )
    expect(auditor.map((w) => w.id)).toContain(ws)

    const plain = listAuditableWorkspaces({ actorId: 'actor-picker-plain', isOwner: false }, { db })
    expect(plain.map((w) => w.id)).not.toContain(ws)
  })

  it('does not offer a deleted workspace', () => {
    const { ws } = fixture()
    db.update(workspaces)
      .set({ deletedAt: '2026-06-30T00:00:00.000Z' })
      .where(eq(workspaces.id, ws))
      .run()
    const list = listAuditableWorkspaces({ actorId: 'actor-install-owner', isOwner: true }, { db })
    expect(list.map((w) => w.id)).not.toContain(ws)
  })
})
