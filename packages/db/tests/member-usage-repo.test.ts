/** Per-member usage read model: same meters as the limits, role-scoped, reads audited. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { METERS, windowFor } from '@learning-hub/core/usage'
import { initDb, memberUsageRepo as repo, setDb, type LearningHubDB } from '../src/index'
import { usageMeters, workspaceAuditLog, workspaceMembers, workspaces } from '../src/schema'

let db: LearningHubDB
const NOW = '2026-12-01T10:00:00.000Z'
const key = 'ai_requests_monthly'
const spec = METERS.find((m) => m.limitKey === key)!
const windowStart = windowFor({ kind: spec.window }, 'UTC', NOW).start

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'mu-')), 'db.sqlite') })
  setDb(db)
  db.insert(workspaces)
    .values({
      id: 'w1',
      name: 'W',
      slug: 'w',
      planId: 'free',
      createdBy: 'own',
      createdWith: {},
      createdAt: NOW,
    })
    .run()
  const m = (id: string, role: string, extra: { removedAt?: string } = {}) =>
    db
      .insert(workspaceMembers)
      .values({
        id,
        workspaceId: 'w1',
        email: `${id}@x.test`,
        displayName: id,
        role,
        state: 'active',
        joinedAt: `2026-11-0${id.length}`,
        ...extra,
      })
      .run()
  m('own', 'owner')
  m('ed', 'editor')
  m('gone', 'editor', { removedAt: NOW })
  const meter = (memberId: string, value: number) =>
    db
      .insert(usageMeters)
      .values({
        workspaceId: 'w1',
        limitKey: key,
        windowStart,
        windowEnd: null,
        memberId,
        value,
        unit: spec.unit,
      })
      .run()
  meter('', 12)
  meter('own', 2)
  meter('ed', 9)
  meter('gone', 1)
})

const read = (viewerId: string, extra: Record<string, unknown> = {}) =>
  repo.readMemberUsage({ workspaceId: 'w1', viewerId, ...extra }, { db, now: NOW })
const cellFor = (v: ReturnType<typeof read>, id: string) =>
  v.rows.find((r) => r.memberId === id)?.cells.find((c) => c.limitKey === key)

describe('readMemberUsage', () => {
  it('gives an owner every row with the same totals the limits read, departed member marked', () => {
    const v = read('own')
    expect(v.scope).toBe('all')
    expect(cellFor(v, 'ed')).toMatchObject({ count: 9, workspaceTotal: 12 })
    expect(v.rows.find((r) => r.memberId === 'gone')?.departed).toBe(true)
  })

  it('gives an editor their own row only', () => {
    const v = read('ed')
    expect(v.scope).toBe('self')
    expect(v.rows.map((r) => r.memberId)).toEqual(['ed'])
  })

  it('refuses someone who is not an active member', () => {
    expect(() => read('gone')).toThrow(/not a member/)
    expect(() => read('ghost')).toThrow(/not a member/)
  })

  it('audits a read by an all-rows viewer and an export, and does not audit a self read', () => {
    read('ed')
    expect(db.select().from(workspaceAuditLog).all()).toHaveLength(0)
    read('own')
    read('own', { exported: true })
    const actions = db
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.workspaceId, 'w1'))
      .all()
    expect(actions.map((a) => [a.actor, a.action])).toEqual([
      ['own', 'usage.members.read'],
      ['own', 'usage.members.exported'],
    ])
  })

  it('refuses a past period beyond retention', () => {
    expect(() => read('own', { at: '2024-01-15T00:00:00.000Z' })).toThrow(/retention/)
  })
})
