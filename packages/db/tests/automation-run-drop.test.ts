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
})
