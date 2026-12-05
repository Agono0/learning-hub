/**
 * The per-rule run split behind the usage surface (AUE-009 rule 9): it counts the same rows
 * `countRunsSince` counts, so the groups always sum to the workspace number for the same window.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as auto from '../src/repos/automations'
import { runsPerRuleSince } from '../src/repos/automation-usage'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'aue-usage-')), 'db.sqlite') })
}
const draft = (name: string) => ({
  name,
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: name } }],
})

describe('runs per rule', () => {
  it('groups the counted rows by rule, sums to the workspace count, and leaves out other windows and workspaces', async () => {
    const db = await setup()
    const a = auto.createRule({ workspaceId: 'w1', ownerId: 'u', draft: draft('A') }, db)
    const b = auto.createRule({ workspaceId: 'w1', ownerId: 'u', draft: draft('B') }, db)
    const z = auto.createRule({ workspaceId: 'w2', ownerId: 'u', draft: draft('Z') }, db)
    const jan = Date.UTC(2026, 0, 15)
    const feb = Date.UTC(2026, 1, 10)
    const since = Date.UTC(2026, 1, 1)
    auto.recordSkippedRun({ ruleId: a.id, workspaceId: 'w1', sourceId: 'old', now: jan }, db)
    for (const s of ['1', '2'])
      auto.recordSkippedRun({ ruleId: a.id, workspaceId: 'w1', sourceId: s, now: feb }, db)
    auto.recordSkippedRun({ ruleId: b.id, workspaceId: 'w1', sourceId: '3', now: feb }, db)
    auto.recordSkippedRun({ ruleId: z.id, workspaceId: 'w2', sourceId: '4', now: feb }, db)
    // A duplicate of the same event is the same run: not counted twice.
    expect(
      auto.recordSkippedRun({ ruleId: a.id, workspaceId: 'w1', sourceId: '1', now: feb }, db),
    ).toBeNull()
    // A drop is its own table and never a run.
    auto.recordRunDrop(
      { workspaceId: 'w1', ruleId: b.id, runKey: 'd', periodStart: '2026-02-01T00:00:00.000Z' },
      db,
    )

    const split = runsPerRuleSince('w1', since, db)
    expect(Object.fromEntries(split.map((r) => [r.ruleId, r.runs]))).toEqual({
      [a.id]: 2,
      [b.id]: 1,
    })
    expect(split.reduce((n, r) => n + r.runs, 0)).toBe(auto.countRunsSince('w1', since, db))
    expect(runsPerRuleSince('nobody', since, db)).toEqual([])
  })
})
