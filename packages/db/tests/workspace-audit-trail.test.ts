/**
 * The audit trail write side against a real database (PRM-040, PRM-041, PRM-042, PRM-043,
 * PRM-044, PRM-045, PRM-047): every writer links to the row before it, the verify walk finds a
 * tampered row, the triggers keep the log append-only, retention deletes whole old days only,
 * denials are sampled, and saved filters store a query and nothing else.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  appendAuditEvent,
  auditRetentionDays,
  createWorkspace,
  deleteAuditFilter,
  exportWorkspaceAudit,
  getRawDb,
  initDb,
  listSavedAuditFilters,
  loadMemberCapabilities,
  recordDenial,
  repeatedDenialsSummary,
  retentionCutoff,
  runAuditRetention,
  saveAuditFilter,
  setWorkspaceSetting,
  verifyWorkspaceAuditChain,
  workspaceAuditLog,
  workspaceMembers,
  workspaceRoles,
  type LearningHubDB,
} from '../src/index'
import { eq } from 'drizzle-orm'

let db: LearningHubDB
const DAY = 86_400_000

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-audit-trail-')), 'a.db') })
})

let seq = 0
function fixture() {
  seq += 1
  const created = createWorkspace(
    {
      name: `Trail ${seq}`,
      slug: `trail-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorId: `u-trail-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      creatorEmail: `owner${seq}@trail.test`,
      creatorLanguage: 'en',
    },
    { db },
  )
  const ws = created.workspaceId
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === ws)!
  const add = (handle: string, role: string) => {
    const id = `${handle}-${ws}`
    db.insert(workspaceMembers)
      .values({
        id,
        workspaceId: ws,
        email: `${handle}@trail.test`,
        displayName: handle,
        role,
        state: 'active',
      })
      .run()
    return id
  }
  return { ws, owner, add }
}

const rowsOf = (ws: string) =>
  db.select().from(workspaceAuditLog).where(eq(workspaceAuditLog.workspaceId, ws)).all()

describe('append and chain', () => {
  it('links every event to the one before it, starting from 64 zeros', () => {
    const { ws, owner } = fixture()
    for (let i = 0; i < 5; i += 1) {
      appendAuditEvent(db, {
        workspaceId: ws,
        actor: owner.id,
        action: 'invite.created',
        target: `i${i}`,
      })
    }
    const rows = rowsOf(ws).sort((a, b) => a.id - b.id)
    expect(rows[0]!.prevHash).toBe('0'.repeat(64))
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i]!.prevHash).toMatch(/^[0-9a-f]{64}$/)
      expect(rows[i]!.prevHash).not.toBe(rows[i - 1]!.prevHash)
    }
    const v = verifyWorkspaceAuditChain(ws, { db })
    expect(v).toMatchObject({ ok: true, capped: false, firstBreak: null })
    expect(v.checked).toBe(rows.length)
  })

  it('refuses an event with no actor or an unknown surface and writes nothing', () => {
    const { ws } = fixture()
    const before = rowsOf(ws).length
    expect(() =>
      appendAuditEvent(db, { workspaceId: ws, actor: '', action: 'invite.created', target: 'x' }),
    ).toThrow(/actor/)
    expect(() =>
      appendAuditEvent(db, {
        workspaceId: ws,
        actor: 'm',
        action: 'invite.created',
        target: 'x',
        surface: 'fax',
      }),
    ).toThrow(/surface/)
    expect(rowsOf(ws)).toHaveLength(before)
  })

  it('stores token and system attribution and a capped plain-text title snapshot', () => {
    const { ws, owner } = fixture()
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: 'tok-1',
      actorType: 'token',
      actorTokenId: 'tok-1',
      onBehalfOf: owner.id,
      surface: 'cli',
      action: 'page.deleted',
      target: 'p1',
      targetTitle: 'ع'.repeat(400),
    })
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: 'system',
      surfaceDetail: 'retention job',
      action: 'audit.retention_run',
      target: ws,
    })
    const rows = rowsOf(ws).sort((a, b) => b.id - a.id)
    expect(rows[0]).toMatchObject({
      actorType: 'system',
      surface: 'system',
      surfaceDetail: 'retention job',
    })
    expect(rows[1]).toMatchObject({
      actorType: 'token',
      actorTokenId: 'tok-1',
      onBehalfOf: owner.id,
      surface: 'cli',
    })
    expect(Array.from(rows[1]!.targetTitle!)).toHaveLength(200)
  })

  it('stores client details only as salted hashes and only when the workspace turned it on', () => {
    const { ws, owner } = fixture()
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: owner.id,
      action: 'invite.created',
      target: 'a',
      clientMeta: { ip: '203.0.113.9', userAgent: 'UA/1' },
    })
    expect(rowsOf(ws).every((r) => r.clientMetaJson === null)).toBe(true)
    setWorkspaceSetting(
      { workspaceId: ws, actorId: owner.id, key: 'auditClientMeta', value: true },
      { db },
    )
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: owner.id,
      action: 'invite.created',
      target: 'b',
      clientMeta: { ip: '203.0.113.9', userAgent: 'UA/1' },
    })
    const last = rowsOf(ws).sort((a, b) => b.id - a.id)[0]!
    const meta = JSON.parse(last.clientMetaJson!)
    expect(meta.ip).toMatch(/^[0-9a-f]{64}$/)
    expect(last.clientMetaJson).not.toContain('203.0.113.9')
    expect(last.clientMetaJson).not.toContain('UA/1')
  })

  it('writes an event with its change or not at all', () => {
    const { ws, owner } = fixture()
    const before = rowsOf(ws).length
    expect(() =>
      db.transaction((tx) => {
        appendAuditEvent(tx as unknown as LearningHubDB, {
          workspaceId: ws,
          actor: owner.id,
          action: 'invite.created',
          target: 'rolled-back',
        })
        throw new Error('the change failed')
      }),
    ).toThrow('the change failed')
    expect(rowsOf(ws)).toHaveLength(before)
    expect(verifyWorkspaceAuditChain(ws, { db }).ok).toBe(true)
  })
})

describe('append only in the database', () => {
  it('refuses UPDATE and refuses DELETE of an event younger than 30 days', () => {
    const { ws, owner } = fixture()
    const id = appendAuditEvent(db, {
      workspaceId: ws,
      actor: owner.id,
      action: 'invite.created',
      target: 'a',
    })
    expect(() =>
      db
        .update(workspaceAuditLog)
        .set({ target: 'changed' })
        .where(eq(workspaceAuditLog.id, id))
        .run(),
    ).toThrow(/append-only/)
    expect(() => db.delete(workspaceAuditLog).where(eq(workspaceAuditLog.id, id)).run()).toThrow(
      /minimum retention/,
    )
    expect(rowsOf(ws).find((r) => r.id === id)!.target).toBe('a')
  })
})

describe('verify finds a tampered log (PRM-043)', () => {
  it('reports the first changed row, writes one chain_broken event, and repairs nothing', () => {
    const { ws, owner } = fixture()
    for (let i = 0; i < 6; i += 1) {
      appendAuditEvent(db, {
        workspaceId: ws,
        actor: owner.id,
        action: 'invite.created',
        target: `i${i}`,
      })
    }
    const rows = rowsOf(ws).sort((a, b) => a.id - b.id)
    const victim = rows[2]!
    const raw = getRawDb()
    raw.exec('DROP TRIGGER workspace_audit_log_no_update')
    try {
      raw
        .prepare('UPDATE workspace_audit_log SET target = ? WHERE id = ?')
        .run('tampered', victim.id)
    } finally {
      raw.exec(`CREATE TRIGGER workspace_audit_log_no_update BEFORE UPDATE ON workspace_audit_log
        BEGIN SELECT RAISE(ABORT, 'workspace_audit_log is append-only'); END;`)
    }
    const v = verifyWorkspaceAuditChain(ws, { db })
    expect(v.ok).toBe(false)
    expect(v.firstBreak).toMatchObject({ firstBreakId: rows[3]!.id, reason: 'hash_mismatch' })
    const again = verifyWorkspaceAuditChain(ws, { db })
    expect(again.ok).toBe(false)
    const broken = rowsOf(ws).filter((r) => r.action === 'audit.chain_broken')
    expect(broken).toHaveLength(1)
    expect(broken[0]).toMatchObject({ actorType: 'system', surfaceDetail: 'audit-verify' })
    expect(rowsOf(ws).find((r) => r.id === victim.id)!.target).toBe('tampered')
  })

  it('treats rows written before the chain as legacy and chains new events after them', () => {
    const ws = `legacy-${Math.random().toString(36).slice(2, 8)}`
    for (const target of ['l1', 'l2']) {
      db.insert(workspaceAuditLog)
        .values({
          workspaceId: ws,
          actor: 'old',
          action: 'invite.created',
          target,
          at: '2026-01-01T00:00:00.000Z',
        })
        .run()
    }
    appendAuditEvent(db, { workspaceId: ws, actor: 'm1', action: 'invite.created', target: 'new' })
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: 'm1',
      action: 'invite.created',
      target: 'newer',
    })
    const v = verifyWorkspaceAuditChain(ws, { db })
    expect(v).toMatchObject({ ok: true, legacyRows: 2, checked: 2 })
  })

  it('states the cap in the result', () => {
    const { ws, owner } = fixture()
    for (let i = 0; i < 8; i += 1) {
      appendAuditEvent(db, {
        workspaceId: ws,
        actor: owner.id,
        action: 'invite.created',
        target: `i${i}`,
      })
    }
    const v = verifyWorkspaceAuditChain(ws, { db, cap: 4 })
    expect(v).toMatchObject({ ok: true, capped: true, cap: 4, checked: 4 })
  })
})

describe('retention (PRM-041)', () => {
  it('deletes whole days older than the window, keeps newer events and writes one summary', () => {
    // A bare workspace id: the first events are the old ones, as they would be in a real log.
    const ws = `ret-${Math.random().toString(36).slice(2, 8)}`
    const owner = { id: 'm-ret' }
    const nowMs = Date.now()
    const old = new Date(nowMs - 200 * DAY).toISOString()
    const mid = new Date(nowMs - 40 * DAY).toISOString()
    for (const at of [old, old, mid, new Date(nowMs).toISOString()]) {
      appendAuditEvent(db, {
        workspaceId: ws,
        actor: owner.id,
        action: 'invite.created',
        target: at,
        at,
      })
    }
    expect(auditRetentionDays(ws, { db })).toBe(90)
    const res = runAuditRetention(ws, { db, nowMs })
    expect(res.deleted).toBe(2)
    expect(res.cutoff).toBe(retentionCutoff(nowMs, 90))
    expect(res.cutoff.endsWith('T00:00:00.000Z')).toBe(true)
    const left = rowsOf(ws)
    expect(left.some((r) => r.at === old)).toBe(false)
    expect(left.some((r) => r.at === mid)).toBe(true)
    const summaries = left.filter((r) => r.action === 'audit.retention_run')
    expect(summaries).toHaveLength(1)
    expect(summaries[0]!.newValue).toMatchObject({ deleted: res.deleted, days: 90 })
    // The chain still verifies from the new oldest row, and a second run deletes nothing.
    expect(verifyWorkspaceAuditChain(ws, { db }).ok).toBe(true)
    expect(runAuditRetention(ws, { db, nowMs }).deleted).toBe(0)
    expect(rowsOf(ws).filter((r) => r.action === 'audit.retention_run')).toHaveLength(1)
  })

  it('reads the window from the setting and refuses values outside 30 to 730 days', () => {
    const { ws, owner } = fixture()
    for (const bad of [29, 731, 90.5]) {
      expect(() =>
        setWorkspaceSetting(
          { workspaceId: ws, actorId: owner.id, key: 'auditRetentionDays', value: bad },
          { db },
        ),
      ).toThrow(/between 30 and 730/)
    }
    setWorkspaceSetting(
      { workspaceId: ws, actorId: owner.id, key: 'auditRetentionDays', value: 365 },
      { db },
    )
    expect(auditRetentionDays(ws, { db })).toBe(365)
  })

  it('cannot be used to delete a young event even with a bad cutoff', () => {
    const { ws, owner } = fixture()
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: owner.id,
      action: 'invite.created',
      target: 'young',
    })
    expect(() =>
      getRawDb()
        .prepare('DELETE FROM workspace_audit_log WHERE workspace_id = ? AND target = ?')
        .run(ws, 'young'),
    ).toThrow(/minimum retention/)
  })
})

describe('denied attempts (PRM-047)', () => {
  const base = (ws: string) => ({
    workspaceId: ws,
    actor: 'mallory',
    capabilityId: 'audit.read',
    resolvedRole: 'editor',
    decisionSource: 'workspace',
    kind: 'action' as const,
  })

  it('records a sensitive denial with the capability, role and source, and never a read', () => {
    const { ws } = fixture()
    expect(recordDenial({ ...base(ws), kind: 'read' }, { db })).toMatchObject({ recorded: false })
    expect(recordDenial({ ...base(ws), capabilityId: 'content.edit' }, { db })).toMatchObject({
      recorded: false,
    })
    expect(recordDenial(base(ws), { db })).toMatchObject({ recorded: true, repeated: false })
    const denied = rowsOf(ws).filter((r) => r.action === 'denied')
    expect(denied).toHaveLength(1)
    expect(denied[0]).toMatchObject({ capabilityId: 'audit.read', actor: 'mallory' })
    expect(denied[0]!.newValue).toMatchObject({
      capability: 'audit.read',
      role: 'editor',
      source: 'workspace',
    })
    expect(JSON.stringify(denied[0])).not.toMatch(/body/i)
  })

  it('samples to one event a minute, counts the rest, and raises one repeated event on the fifth', () => {
    const { ws } = fixture()
    const t0 = Date.now()
    const out = [0, 5_000, 10_000, 15_000, 20_000, 25_000].map((dt) =>
      recordDenial(base(ws), { db, nowMs: t0 + dt }),
    )
    expect(out.map((o) => o.recorded)).toEqual([true, false, false, false, false, false])
    expect(out.map((o) => o.repeated)).toEqual([false, false, false, false, true, false])
    const rows = rowsOf(ws)
    expect(rows.filter((r) => r.action === 'denied')).toHaveLength(1)
    expect(rows.filter((r) => r.action === 'denials.repeated')).toHaveLength(1)
    // After the minute the next denial is recorded and carries the suppressed count.
    expect(recordDenial(base(ws), { db, nowMs: t0 + 61_000 })).toMatchObject({ recorded: true })
    const second = rowsOf(ws)
      .filter((r) => r.action === 'denied')
      .sort((a, b) => b.id - a.id)[0]!
    expect((second.newValue as { suppressed: number }).suppressed).toBe(5)
    const banner = repeatedDenialsSummary(ws, { db, nowMs: t0 + 61_000 })
    expect(banner).toMatchObject({ count: 1, capabilities: ['audit.read'] })
  })

  it('keeps separate counters for another actor or another capability', () => {
    const { ws } = fixture()
    const t0 = Date.now()
    expect(recordDenial(base(ws), { db, nowMs: t0 }).recorded).toBe(true)
    expect(recordDenial({ ...base(ws), actor: 'eve' }, { db, nowMs: t0 + 1000 }).recorded).toBe(
      true,
    )
    expect(
      recordDenial(
        { ...base(ws), capabilityId: 'danger.delete-workspace' },
        { db, nowMs: t0 + 2000 },
      ).recorded,
    ).toBe(true)
  })
})

describe('saved filters (PRM-045 rule 5)', () => {
  it('stores a named query per principal, drops unknown keys, and replaces by name', () => {
    const { ws, owner } = fixture()
    saveAuditFilter(
      {
        workspaceId: ws,
        principalId: owner.id,
        name: 'Removals',
        filter: { actions: ['member.removed'], rows: [{ id: 1 }], results: 'x', target: 'm1' },
      },
      { db },
    )
    saveAuditFilter(
      {
        workspaceId: ws,
        principalId: owner.id,
        name: 'Removals',
        filter: { actions: ['member.removed', 'invite.revoked'] },
      },
      { db },
    )
    const list = listSavedAuditFilters(ws, owner.id, { db })
    expect(list).toHaveLength(1)
    expect(list[0]!.filterJson).toEqual({ actions: ['member.removed', 'invite.revoked'] })
    expect(listSavedAuditFilters(ws, 'someone-else', { db })).toHaveLength(0)
    expect(
      deleteAuditFilter({ workspaceId: ws, principalId: 'someone-else', id: list[0]!.id }, { db }),
    ).toBe(false)
    expect(
      deleteAuditFilter({ workspaceId: ws, principalId: owner.id, id: list[0]!.id }, { db }),
    ).toBe(true)
  })

  it('refuses an empty name and a 21st filter', () => {
    const { ws, owner } = fixture()
    expect(() =>
      saveAuditFilter({ workspaceId: ws, principalId: owner.id, name: ' ', filter: {} }, { db }),
    ).toThrow()
    for (let i = 0; i < 20; i += 1) {
      saveAuditFilter({ workspaceId: ws, principalId: owner.id, name: `f${i}`, filter: {} }, { db })
    }
    expect(() =>
      saveAuditFilter(
        { workspaceId: ws, principalId: owner.id, name: 'one more', filter: {} },
        { db },
      ),
    ).toThrow(/at most 20/)
  })
})

describe('capabilities of a custom role (ADX-002)', () => {
  it('resolves a member on a custom role from its stored capabilities, not as "no role"', () => {
    const { ws, owner, add } = fixture()
    db.insert(workspaceRoles)
      .values({
        id: `auditor-${ws}`,
        workspaceId: ws,
        name: 'Auditor',
        baseRole: 'admin',
        capabilities: ['content.read', 'audit.read'],
        createdBy: owner.id,
        createdAt: new Date().toISOString(),
      })
      .run()
    const m = add('aud', `auditor-${ws}`)
    const got = loadMemberCapabilities(ws, m, { db })
    expect(got.active).toBe(true)
    expect([...got.capabilities].sort()).toEqual(['audit.read', 'content.read'])
    expect(
      exportWorkspaceAudit({ workspaceId: ws, viewerMemberId: m, format: 'json' }, { db }).rows,
    ).toBeGreaterThan(0)
  })
})
