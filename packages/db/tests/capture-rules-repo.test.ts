/**
 * Migration 230 and the capture rules repository (spec 17.25, RLS-001 and RLS-002).
 *
 * The migration is registered by the integrator when this lands, so the tests apply it directly
 * (twice, proving idempotence), the same stand-in the saved-searches tests use for 229.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { createMigrationContext } from '../src/migrations'
import { captureRulesMigration } from '../src/migrations/230-capture-rules'
import {
  captureRulesRepo,
  createQuickCapture,
  getRawDb,
  initDb,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { quickCaptures } from '../src/schema'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'crules-')), 'db.sqlite') })
  setDb(db)
  captureRulesMigration.up(createMigrationContext(getRawDb()))
  captureRulesMigration.up(createMigrationContext(getRawDb()))
})

/** Read the stored row straight from the table, so the rule columns (pinned, course) are typed. */
function storedCapture(id: number) {
  return db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
}

const containsBio = {
  condition: { type: 'contains', value: 'biology' } as const,
  action: { type: 'add-tag', value: 'bio' } as const,
}

describe('migration 230', () => {
  it('creates both tables and adds the capture columns, idempotently', () => {
    const tables = getRawDb()
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('capture_rules','capture_rule_log') ORDER BY name",
      )
      .all()
    expect(tables).toHaveLength(2)
    const cols = getRawDb().pragma('table_info("quick_captures")') as { name: string }[]
    expect(cols.map((c) => c.name)).toEqual(expect.arrayContaining(['pinned', 'course']))
  })
})

describe('rule storage', () => {
  it('adds, lists in run order, pauses and removes', () => {
    const first = captureRulesRepo.addRule(containsBio, { db, now })
    expect(first.ok).toBe(true)
    captureRulesRepo.addRule(
      { condition: { type: 'source', value: 'example.edu' }, action: { type: 'pin', value: '' } },
      { db, now },
    )
    const list = captureRulesRepo.listRules({ db })
    expect(list).toHaveLength(2)
    expect(list[0]!.condition.value).toBe('biology')
    expect(captureRulesRepo.addRule(containsBio, { db, now })).toEqual({
      ok: false,
      error: 'duplicate',
    })
    const key = list[0]!.id
    expect(captureRulesRepo.setRuleEnabled(key, false, { db })).toBe(true)
    expect(captureRulesRepo.listRules({ db })[0]!.enabled).toBe(false)
    expect(captureRulesRepo.setRuleEnabled('rule_nope', true, { db })).toBe(false)
    expect(captureRulesRepo.removeRule(key, { db })).toBe(true)
    expect(captureRulesRepo.removeRule(key, { db })).toBe(false)
  })

  it('the live rule-key index is partial (a full index would block tombstoned keys)', () => {
    // Same guard as saved_searches: ensureSchema drops WHERE clauses, so the partial index must
    // be asserted from sqlite_master or a regression would silently block deleted keys.
    const row = getRawDb()
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'index' AND name = 'capture_rules_rule_key_uq'",
      )
      .get() as { sql: string } | undefined
    expect(row?.sql).toMatch(/WHERE\s+"?deleted_at"?\s+IS\s+NULL/i)
  })

  it('deletes as a tombstone the sync engine can carry, and the key can be recreated', () => {
    // Same ruling as saved_searches: rules sync (rule:<ruleKey>), so a delete must leave a row
    // behind; the partial unique index frees the key for a fresh rule.
    captureRulesRepo.addRule(containsBio, { db, now })
    const key = captureRulesRepo.listRules({ db })[0]!.id
    expect(captureRulesRepo.removeRule(key, { db })).toBe(true)
    const tombstones = getRawDb()
      .prepare(
        'SELECT COUNT(*) AS n FROM capture_rules WHERE rule_key = ? AND deleted_at IS NOT NULL',
      )
      .get(key) as { n: number }
    expect(tombstones.n).toBe(1)
    expect(captureRulesRepo.listRules({ db })).toEqual([])
    // A fresh rule gets a fresh key and the partial index allows it (the tombstone keeps the old one).
    const again = captureRulesRepo.addRule(containsBio, { db, now })
    expect(again.ok).toBe(true)
    expect(captureRulesRepo.listRules({ db })).toHaveLength(1)
    // Pausing an unknown (tombstoned-only) key misses.
    expect(captureRulesRepo.setRuleEnabled('rule_nope', true, { db })).toBe(false)
  })
})

describe('applyRulesToCapture', () => {
  it('files a new capture and logs the before-state, in one transaction', () => {
    captureRulesRepo.addRule(containsBio, { db, now })
    captureRulesRepo.addRule(
      {
        condition: { type: 'contains', value: 'biology' },
        action: { type: 'file-to-course', value: 'BIO 101' },
      },
      { db, now },
    )
    const capture = createQuickCapture({
      text: 'notes on biology',
      sourceUrl: null,
      sourceTitle: null,
      tags: ['uni'],
    })
    const run = captureRulesRepo.applyRulesToCapture(capture.id, { db, now })
    expect(run.applied).toBe(2)
    const stored = storedCapture(capture.id)
    expect(stored?.tags).toEqual(['uni', 'bio'])
    expect(stored?.course).toBe('BIO 101')
    const log = captureRulesRepo.listRuleLog({ db })
    expect(log).toHaveLength(2)
    expect(log[0]).toMatchObject({ captureId: capture.id, tagsBefore: ['uni'] })
    expect(log[1]).toMatchObject({ courseBefore: null })
    expect(log[0]!.runId).toBe(log[1]!.runId)
  })

  it('a paused rule does nothing and an unknown capture is a no-op', () => {
    const added = captureRulesRepo.addRule(containsBio, { db, now })
    if (!added.ok) throw new Error('expected ok')
    captureRulesRepo.setRuleEnabled(added.rule.id, false, { db })
    const capture = createQuickCapture({
      text: 'biology',
      sourceUrl: null,
      sourceTitle: null,
      tags: [],
    })
    expect(captureRulesRepo.applyRulesToCapture(capture.id, { db, now }).applied).toBe(0)
    expect(captureRulesRepo.applyRulesToCapture(99999, { db, now }).runId).toBeNull()
  })

  it('the log trims to the newest 100 entries', () => {
    captureRulesRepo.addRule(containsBio, { db, now })
    for (let i = 0; i < 60; i++) {
      const c = createQuickCapture({
        text: `biology ${i}`,
        sourceUrl: null,
        sourceTitle: null,
        tags: [],
      })
      captureRulesRepo.applyRulesToCapture(c.id, { db, now: new Date(now.getTime() + i * 1000) })
    }
    // Two entries per capture would be 120; the pin rule adds one more per capture.
    captureRulesRepo.addRule(
      { condition: { type: 'contains', value: 'biology' }, action: { type: 'pin', value: '' } },
      { db, now },
    )
    for (let i = 60; i < 70; i++) {
      const c = createQuickCapture({
        text: `biology ${i}`,
        sourceUrl: null,
        sourceTitle: null,
        tags: [],
      })
      captureRulesRepo.applyRulesToCapture(c.id, { db, now: new Date(now.getTime() + i * 1000) })
    }
    expect(captureRulesRepo.listRuleLog({ db }).length).toBeLessThanOrEqual(100)
  })
})

describe('undoRuleRun', () => {
  it('restores exactly the last run of the one rule and keeps a later rule’s work', () => {
    const tagger = captureRulesRepo.addRule(containsBio, { db, now })
    const pinner = captureRulesRepo.addRule(
      { condition: { type: 'contains', value: 'biology' }, action: { type: 'pin', value: '' } },
      { db, now },
    )
    if (!tagger.ok || !pinner.ok) throw new Error('expected ok')
    const capture = createQuickCapture({
      text: 'biology',
      sourceUrl: null,
      sourceTitle: null,
      tags: ['keep'],
    })
    captureRulesRepo.applyRulesToCapture(capture.id, { db, now })
    expect(captureRulesRepo.undoRuleRun(tagger.rule.id, { db })).toBe(1)
    let stored = storedCapture(capture.id)
    expect(stored?.tags).toEqual(['keep'])
    // The pin came from another rule in the same run and survives the undo.
    expect(stored?.pinned).toBe(true)
    // Nothing left to undo for that rule; the other rule still has its run.
    expect(captureRulesRepo.undoRuleRun(tagger.rule.id, { db })).toBe(0)
    expect(captureRulesRepo.undoRuleRun(pinner.rule.id, { db })).toBe(1)
    stored = storedCapture(capture.id)
    expect(stored?.pinned).toBe(false)
  })
})
