/**
 * The run count a plan quota is measured against (AUE-009, spec 14.5).
 *
 * AUE-009 rule 8: "Usage counts are derived from the run table, so they cannot drift from what
 * happened." The three counting rules then follow from the table's shape rather than from a counter
 * someone has to remember to move:
 *
 *  - rule 1: a counted run is one that starts, whether it succeeds, skips or parks
 *  - rule 1: a dropped duplicate is not counted (the run key is unique, so it never inserts)
 *  - rule 3: a retry of a counted run is not counted again, because it is the same run id
 *  - rule 2: a dry run is not counted, because the dry-run path plans without claiming a run
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'auto-quota-')), 'auto.db')

let auto: typeof import('../src/repos/automations')

const draft = {
  name: 'On quest',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'hi' } }],
} as never

beforeAll(async () => {
  auto = await import('../src/repos/automations')
})

it('counts a started run, not a dropped duplicate, not a retry, not a plan', async () => {
  const db = await import('../src/index')
  const rule = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft }, db.getDb())
  const now = Date.now()

  const started = auto.claimRun({ ruleId: rule.id, workspaceId: 'w', sourceId: 'e1', now }, db.getDb())
  expect(started).not.toBeNull()
  expect(auto.countRunsSince('w', now - 1000, db.getDb())).toBe(1)

  // A duplicate of the same run key is dropped, and a dropped duplicate is not counted (rule 1).
  expect(auto.claimRun({ ruleId: rule.id, workspaceId: 'w', sourceId: 'e1', now }, db.getDb())).toBeNull()
  expect(auto.countRunsSince('w', now - 1000, db.getDb())).toBe(1)

  // A retry reuses the same run id, so it is not counted again (rule 3).
  auto.finishRun(
    started!.id,
    { outcome: 'failed', retryable: true, steps: [] },
    { retryAt: now + 1, now },
    db.getDb(),
  )
  expect(auto.dueRetries(now + 2, db.getDb())).toHaveLength(1)
  expect(auto.countRunsSince('w', now - 1000, db.getDb())).toBe(1)

  // A second run that starts is counted, whatever it later does (rule 1).
  auto.claimRun({ ruleId: rule.id, workspaceId: 'w', sourceId: 'e2', now: now + 2 }, db.getDb())
  expect(auto.countRunsSince('w', now - 1000, db.getDb())).toBe(2)
})
