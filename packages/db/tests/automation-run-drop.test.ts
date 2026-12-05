/**
 * AUE-009 rules 5 to 7: a run over the workspace's monthly cap is dropped, not run, and the refusal
 * leaves nothing behind - no run row, the count the cap reads unmoved, the rule still enabled.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as auto from '../src/repos/automations'
import { dispatchEvent, type RunQuota } from '../src/automation-engine'
import { quotaFromLimit } from '../src/repos/automation-quota'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'aue-drop-')), 'db.sqlite') })
}

const draft = () => ({
  name: 'R',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'Done' } }],
})
const ev = (id: string) => ({
  type: 'quest.completed',
  workspaceId: 'wq',
  sourceId: id,
  payload: { questId: 'daily' },
})

describe('the monthly run cap', () => {
  it('drops a run over the cap without writing a run row, and keeps the rule enabled', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(rule.id, true, db)
    const now = Date.now()
    const at = new Date(now)
    const periodStart = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1)).toISOString()
    const quota: RunQuota = { limit: 1, periodStart, resetAt: null }
    const o = { executor: async () => ({ ok: true }), runQuota: () => quota, now }

    expect(await dispatchEvent(ev('s1'), o, db)).toMatchObject({ ran: 1, dropped: 0 })

    // The cap is one, so the second run is dropped and counted as such, not as a failure.
    expect(await dispatchEvent(ev('s2'), o, db)).toMatchObject({ ran: 0, dropped: 1 })

    // Nothing left behind: one run row, one drop row, the count the cap reads unmoved.
    expect(auto.countRunsSince('wq', Date.parse(periodStart), db)).toBe(1)
    expect(auto.dropsInPeriod('wq', periodStart, db)).toHaveLength(1)
    // The drop is per run and the rule stays enabled; nothing is deleted and nothing is switched off.
    expect(auto.getRule(rule.id, db)?.enabled).toBe(true)

    // A second attempt gets the same answer, and adds one drop: that is what "tell the owner once
    // per period" counts, rather than a flag someone has to remember to set.
    expect(await dispatchEvent(ev('s3'), o, db)).toMatchObject({ ran: 0, dropped: 1 })
    expect(auto.dropsInPeriod('wq', periodStart, db)).toHaveLength(2)
    expect(auto.countRunsSince('wq', Date.parse(periodStart), db)).toBe(1)
  })

  it('does not touch the quota when the plan does not cap runs', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(rule.id, true, db)
    const periodStart = '2026-12-01T00:00:00.000Z'
    const quota: RunQuota = { limit: null, periodStart, resetAt: null }
    const o = { executor: async () => ({ ok: true }), runQuota: () => quota, now: Date.now() }
    expect(await dispatchEvent(ev('s1'), o, db)).toMatchObject({ ran: 1, dropped: 0 })
    expect(await dispatchEvent(ev('s2'), o, db)).toMatchObject({ ran: 1, dropped: 0 })
    expect(auto.dropsInPeriod('wq', periodStart, db)).toHaveLength(0)
  })

  it('refuses, and records why, when the plan has no limit key', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(rule.id, true, db)
    const periodStart = '2026-12-01T00:00:00.000Z'
    const quota = quotaFromLimit(undefined, periodStart, null)
    expect(quota).toMatchObject({ limit: null, unreadable: true })
    const o = { executor: async () => ({ ok: true }), runQuota: () => quota, now: Date.now() }
    expect(await dispatchEvent(ev('s1'), o, db)).toMatchObject({ ran: 0, dropped: 1 })
    expect(auto.dropsInPeriod('wq', periodStart, db).map((d) => d.code)).toEqual([
      'limit_unreadable',
    ])
    expect(auto.countRunsSince('wq', 0, db)).toBe(0)
    expect(auto.getRule(rule.id, db)).toMatchObject({ enabled: true, pausedReason: null })
  })

  it('reads only an explicit unlimited as no cap', () => {
    const p = '2026-12-01T00:00:00.000Z'
    expect(quotaFromLimit(Infinity, p, null)).toEqual({
      limit: null,
      periodStart: p,
      resetAt: null,
    })
    expect(quotaFromLimit(100, p, null).limit).toBe(100)
    expect(quotaFromLimit(Number.NaN, p, null).unreadable).toBe(true)
  })

  it('resolves the quota once per dispatch for a 3-rule workspace', async () => {
    const db = await setup()
    for (let i = 0; i < 3; i++) {
      const r = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
      auto.setEnabled(r.id, true, db)
    }
    let calls = 0
    const periodStart = '2026-12-01T00:00:00.000Z'
    const runQuota = () => (calls++, { limit: 100, periodStart, resetAt: null })
    const o = { executor: async () => ({ ok: true }), runQuota, now: Date.now() }
    expect(await dispatchEvent(ev('s1'), o, db)).toMatchObject({ ran: 3 })
    expect(calls).toBe(1)
  })

  it('a drop never moves the count, and a duplicate drop is one drop', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(rule.id, true, db)
    const periodStart = '2026-12-01T00:00:00.000Z'
    const o = {
      executor: async () => ({ ok: true }),
      runQuota: () => ({ limit: 0, periodStart, resetAt: null }) as RunQuota,
      now: Date.parse('2026-12-04T00:00:00Z'),
    }
    const before = auto.countRunsSince('wq', Date.parse(periodStart), db)
    await dispatchEvent(ev('s1'), o, db)
    await dispatchEvent(ev('s1'), o, db)
    expect(auto.countRunsSince('wq', Date.parse(periodStart), db)).toBe(before)
    expect(auto.dropsInPeriod('wq', periodStart, db)).toHaveLength(1)
    expect(auto.listRuns(rule.id, 10, db)).toHaveLength(0)
  })
})

describe('what counts as a run (AUE-009 rules 1 and 3)', () => {
  const missing = () => ({
    ...draft(),
    conditions: [{ path: 'payload.questId', operator: 'is', value: 'never' }],
  })
  const periodStart = '2026-12-01T00:00:00.000Z'
  const o = () => ({
    executor: async () => ({ ok: true }),
    runQuota: () => ({ limit: 100, periodStart, resetAt: null }) as RunQuota,
    now: Date.parse('2026-12-04T00:00:00Z'),
  })
  const used = (db: Awaited<ReturnType<typeof setup>>) =>
    auto.countRunsSince('wq', Date.parse(periodStart), db)

  it('a condition miss moves the count by one, a duplicate of it does not', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: missing() }, db)
    auto.setEnabled(rule.id, true, db)
    expect(used(db)).toBe(0)
    expect(await dispatchEvent(ev('s1'), o(), db)).toMatchObject({ ran: 0, skipped: 1 })
    expect(used(db)).toBe(1)
    expect(await dispatchEvent(ev('s1'), o(), db)).toMatchObject({ skipped: 1 })
    expect(used(db)).toBe(1)
  })

  it('a condition miss over the cap is dropped, not counted', async () => {
    const db = await setup()
    const rule = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: missing() }, db)
    auto.setEnabled(rule.id, true, db)
    const capped = {
      ...o(),
      runQuota: () => ({ limit: 0, periodStart, resetAt: null }) as RunQuota,
    }
    expect(await dispatchEvent(ev('s1'), capped, db)).toMatchObject({ dropped: 1 })
    expect(used(db)).toBe(0)
  })

  it('a disabled rule writes nothing', async () => {
    const db = await setup()
    auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: missing() }, db)
    await dispatchEvent(ev('s1'), o(), db)
    expect(used(db)).toBe(0)
  })

  it('countRunsSince equals the rows the engine wrote for the window', async () => {
    const db = await setup()
    const hit = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: draft() }, db)
    const miss = auto.createRule({ workspaceId: 'wq', ownerId: 'u', draft: missing() }, db)
    auto.setEnabled(hit.id, true, db)
    auto.setEnabled(miss.id, true, db)
    for (const id of ['s1', 's2', 's2']) await dispatchEvent(ev(id), o(), db)
    const rows = [...auto.listRuns(hit.id, 50, db), ...auto.listRuns(miss.id, 50, db)]
    expect(rows).toHaveLength(4)
    expect(used(db)).toBe(rows.length)
  })
})
