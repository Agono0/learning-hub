/**
 * Learning HUB, inbox rules repository (migration 230, spec 17 file 25, RLS-001 and RLS-002).
 *
 * Storage and application only: every rule-language decision (matching, order, conflicts, the undo
 * plan) lives in the pure core module `capture/rules`, so the database only persists rows and
 * applies the actions the core returns. Application is one transaction per capture: the action
 * writes and their log entries land together or not at all.
 *
 * Where rules run: the quick-capture creation route calls {@link applyRulesToCapture} right after
 * the insert, so a new capture is filed before anyone sees it. The log keeps the newest 100
 * entries (core `MAX_RULE_LOG`) and is device-local (the integrator SKIP-lists it for sync).
 */
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import {
  MAX_RULE_LOG,
  addRule as coreAddRule,
  applyRules,
  type CaptureRule,
  type CaptureRuleAction,
  type CaptureRuleCondition,
  type RuleError,
  type RuleLogEntry,
} from '@learning-hub/core/capture/rules'
import { getDb, type LearningHubDB } from '../client'
import { captureRuleLog, captureRules, quickCaptures, type CaptureRuleRow } from '../schema'
import { applyAutoTags } from './capture-auto-tags'
import { withTransaction, type Transaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

export type RuleStoreResult = { ok: true; rule: CaptureRule } | { ok: false; error: RuleError }

const toCore = (row: CaptureRuleRow): CaptureRule => ({
  id: row.ruleKey,
  condition: { type: row.conditionType as CaptureRuleCondition['type'], value: row.conditionValue },
  action: { type: row.actionType as CaptureRuleAction['type'], value: row.actionValue },
  enabled: row.enabled,
  createdAt: row.createdAt,
})

/** All live rules in run order (position), the list the core functions take. Tombstones stay out. */
export function listRules(opts: Opts = {}): CaptureRule[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureRules)
    .where(isNull(captureRules.deletedAt))
    .orderBy(asc(captureRules.position))
    .all()
    .map(toCore)
}

/** Validate and store a new rule; it runs last. */
export function addRule(
  input: { condition: CaptureRuleCondition; action: CaptureRuleAction },
  opts: Opts = {},
): RuleStoreResult {
  const db = opts.db ?? getDb()
  const list = listRules(opts)
  const result = coreAddRule(list, input, opts.now ?? new Date())
  if (!result.ok) return { ok: false, error: result.error }
  const at = (opts.now ?? new Date()).toISOString()
  db.insert(captureRules)
    .values({
      ruleKey: result.rule.id,
      conditionType: result.rule.condition.type,
      conditionValue: result.rule.condition.value,
      actionType: result.rule.action.type,
      actionValue: result.rule.action.value,
      enabled: true,
      position: list.length,
      createdAt: at,
      updatedAt: at,
    })
    .run()
  return { ok: true, rule: result.rule }
}

/** Pause or resume a rule (RLS-002 rule 5). Returns false for an unknown key. */
export function setRuleEnabled(ruleKey: string, enabled: boolean, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .update(captureRules)
    .set({ enabled, updatedAt: at })
    .where(and(eq(captureRules.ruleKey, ruleKey), isNull(captureRules.deletedAt)))
    .returning()
    .get()
  return row !== undefined
}

/**
 * Delete a rule as a TOMBSTONE (`deleted_at` set): the row stays so sync propagates the deletion
 * (a hard delete is indistinguishable from a rule that never existed), and the partial unique
 * index frees the key for a fresh rule. The log keeps its entries, so undo still works.
 */
export function removeRule(ruleKey: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .update(captureRules)
    .set({ deletedAt: at, updatedAt: at })
    .where(and(eq(captureRules.ruleKey, ruleKey), isNull(captureRules.deletedAt)))
    .returning()
    .get()
  return row !== undefined
}

/** Load the log, oldest first (the core undo plan expects chronological order). */
export function listRuleLog(opts: Opts = {}): RuleLogEntry[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureRuleLog)
    .orderBy(asc(captureRuleLog.id))
    .all()
    .map((r) => ({
      captureId: r.captureId,
      ruleId: r.ruleKey,
      action: { type: r.actionType as CaptureRuleAction['type'], value: r.actionValue },
      tagsBefore: r.tagsBefore ?? undefined,
      courseBefore: r.courseBefore,
      pinnedBefore: r.pinnedBefore ?? undefined,
      appliedAt: r.appliedAt,
      runId: r.runId,
    }))
}

function trimLog(tx: Transaction): void {
  tx.run(sql`
    DELETE FROM capture_rule_log
    WHERE id NOT IN (SELECT id FROM capture_rule_log ORDER BY id DESC LIMIT ${MAX_RULE_LOG})
  `)
}

/**
 * Run the enabled rules over one capture and apply every action the core returns, logging the
 * before-state of each touched field in the same transaction. `stopOnFirstMatch` is the person's
 * choice (RLS-001 rule 4); the creation route passes the server default (false) because the
 * setting is device-local today, which the rules page's preview reflects.
 */
export function applyRulesToCapture(
  captureId: number,
  options: { stopOnFirstMatch?: boolean } & Opts = {},
): { applied: number; runId: string | null } {
  const db = options.db ?? getDb()
  const now = options.now ?? new Date()
  // Auto tags first (RLS-003), so a rule such as `has-tag` can see them. Pure pattern matching;
  // a failure here must not stop the rules or lose the capture.
  try {
    applyAutoTags(captureId, options)
  } catch (e) {
    console.error('[db] auto tags failed for a capture:', e)
  }
  const capture = db.select().from(quickCaptures).where(eq(quickCaptures.id, captureId)).get()
  if (!capture) return { applied: 0, runId: null }
  const run = applyRules(
    listRules(options),
    {
      text: capture.text,
      sourceTitle: capture.sourceTitle,
      sourceUrl: capture.sourceUrl,
      tags: capture.tags ?? [],
    },
    { stopOnFirstMatch: options.stopOnFirstMatch },
  )
  if (run.actions.length === 0) return { applied: 0, runId: null }

  const runId = `run_${now.getTime()}_${captureId}`
  const appliedAt = now.toISOString()
  withTransaction((tx) => {
    let tags = [...(capture.tags ?? [])]
    let course = capture.course
    // `pinned` is nullable (an older device's merged row carries no value), and null reads as false.
    let pinned = capture.pinned ?? false
    for (const applied of run.actions) {
      const { action } = applied
      const entry: Omit<RuleLogEntry, 'runId'> & { runId: string } = {
        captureId,
        ruleId: applied.ruleId,
        action,
        appliedAt,
        runId,
      }
      if (action.type === 'add-tag') {
        entry.tagsBefore = [...tags]
        if (!tags.some((t) => t.toLocaleLowerCase() === action.value.toLocaleLowerCase())) {
          tags = [...tags, action.value]
        }
      } else if (action.type === 'file-to-course') {
        entry.courseBefore = course
        course = action.value
      } else {
        entry.pinnedBefore = pinned
        pinned = true
      }
      tx.insert(captureRuleLog)
        .values({
          captureId,
          ruleKey: applied.ruleId,
          actionType: action.type,
          actionValue: action.value,
          tagsBefore: entry.tagsBefore ?? null,
          courseBefore: entry.courseBefore ?? null,
          pinnedBefore: entry.pinnedBefore ?? null,
          appliedAt,
          runId,
        })
        .run()
    }
    tx.update(quickCaptures)
      .set({ tags, course, pinned })
      .where(eq(quickCaptures.id, captureId))
      .run()
    trimLog(tx)
  }, db)
  return { applied: run.actions.length, runId }
}

/**
 * Revert one rule's last run (RLS-002 rule 3): restore the logged before-state of each touched
 * field and drop those log entries, in one transaction. Returns the number of captures reverted.
 */
export function undoRuleRun(ruleKey: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const log = listRuleLog(opts).filter((e) => e.ruleId === ruleKey)
  if (log.length === 0) return 0
  const lastRunId = log[log.length - 1]!.runId
  const entries = log.filter((e) => e.runId === lastRunId).reverse()
  let reverted = 0
  withTransaction((tx) => {
    for (const e of entries) {
      // Restore exactly the field this entry's action changed; the before-state rides the entry.
      const patch: { tags?: string[]; course?: string | null; pinned?: boolean } = {}
      if (e.action.type === 'add-tag' && e.tagsBefore) patch.tags = e.tagsBefore
      if (e.action.type === 'file-to-course') patch.course = e.courseBefore ?? null
      if (e.action.type === 'pin' && e.pinnedBefore !== undefined) patch.pinned = e.pinnedBefore
      tx.update(quickCaptures).set(patch).where(eq(quickCaptures.id, e.captureId)).run()
      reverted += 1
    }
    // Drop only this rule's entries of that run; other rules' entries of the same run stay.
    tx.delete(captureRuleLog)
      .where(and(eq(captureRuleLog.runId, lastRunId), eq(captureRuleLog.ruleKey, ruleKey)))
      .run()
  }, db)
  return reverted
}
