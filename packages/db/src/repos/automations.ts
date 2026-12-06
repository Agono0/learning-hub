/**
 * Automation storage (lane L7, spec 14.5): rules, runs, retries and pausing.
 *
 * Decisions (is a rule valid, does a run happen, how long to back off) are made by the
 * pure code in `@learning-hub/core/automations`. This repo only stores outcomes. Two
 * guarantees live here because only the database can give them:
 *   - a run is recorded by inserting a row with a UNIQUE `run_key`; if the insert finds the
 *     key already present the run is a duplicate and nothing executes (AUE-003 rule 2);
 *   - a rule and its pause reason are written in one statement, so "paused for failures"
 *     can never be seen without the rule being disabled.
 */
import { and, asc, desc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import {
  AUTOMATION_LIMITS,
  AutomationError,
  assertValidAction,
  assertValidTrigger,
  runKey,
  validateRule,
  type PausedReason,
  type RuleDraft,
  type RuleSource,
  type RunResult,
} from '@learning-hub/core/automations'
import { randomUUID } from 'node:crypto'
import { getDb, type LearningHubDB } from '../client'
import { claimDueRetryRow } from './retry-claim'
import {
  automationRunDrops,
  automationDateFires,
  automationRules,
  automationRuns,
  type AutomationRuleRow,
  type AutomationRunRow,
  AutomationRunDropRow,
} from '../schema'

const newId = (p: string) => `${p}_${randomUUID().replace(/-/g, '').slice(0, 20)}`

/** Validate fully (shape, catalog, action params) and return the cleaned draft. */
export function checkDraft(input: unknown, source?: RuleSource): RuleDraft {
  const draft = validateRule(input, source ? { source } : {})
  assertValidTrigger(draft.trigger)
  for (const a of draft.actions) assertValidAction(a)
  return draft
}

export function createRule(
  input: {
    workspaceId: string
    ownerId: string
    draft: unknown
    /** The template the draft came from, recorded for explanation only (AUA-003 rule 8). */
    template?: { id: string; version: number }
    /** Where the draft came from, so a mail-reading rule from a template is refused (EML-005). */
    source?: RuleSource
    now?: number
  },
  db: LearningHubDB = getDb(),
): AutomationRuleRow {
  const d = checkDraft(input.draft, input.source)
  const count = db
    .select({ n: sql<number>`count(*)` })
    .from(automationRules)
    .where(
      and(eq(automationRules.workspaceId, input.workspaceId), isNull(automationRules.deletedAt)),
    )
    .get()?.n
  if ((count ?? 0) >= AUTOMATION_LIMITS.rulesPerWorkspace)
    throw new AutomationError(
      'rule_limit',
      `A workspace holds at most ${AUTOMATION_LIMITS.rulesPerWorkspace} rules`,
    )
  const now = input.now ?? Date.now()
  const row: AutomationRuleRow = {
    id: newId('auto'),
    streakResetAt: null,
    workspaceId: input.workspaceId,
    ownerId: input.ownerId,
    name: d.name,
    description: d.description,
    // A new rule starts disabled: the author tests it with a dry run first (AUE-009 rule 1).
    enabled: false,
    pausedReason: null,
    autoPause: d.autoPause ?? true,
    triggerKind: d.trigger.type,
    triggerEvent: d.trigger.type === 'event' ? d.trigger.event : '',
    trigger: d.trigger as unknown as Record<string, unknown>,
    conditions: d.conditions as unknown as Record<string, unknown>[],
    actions: d.actions as unknown as Record<string, unknown>[],
    lastSlotAt: null,
    templateId: input.template?.id ?? null,
    templateVersion: input.template?.version ?? null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(automationRules).values(row).run()
  return row
}

export function getRule(id: string, db: LearningHubDB = getDb()): AutomationRuleRow | null {
  return (
    db
      .select()
      .from(automationRules)
      .where(and(eq(automationRules.id, id), isNull(automationRules.deletedAt)))
      .get() ?? null
  )
}

export function listRules(workspaceId: string, db: LearningHubDB = getDb()): AutomationRuleRow[] {
  return db
    .select()
    .from(automationRules)
    .where(and(eq(automationRules.workspaceId, workspaceId), isNull(automationRules.deletedAt)))
    .orderBy(asc(automationRules.createdAt))
    .all()
}

/** Enabled, unpaused event rules for one event: the dispatcher's hot path (indexed). */
export function listRulesForEvent(event: string, db: LearningHubDB = getDb()): AutomationRuleRow[] {
  return db
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.triggerKind, 'event'),
        eq(automationRules.triggerEvent, event),
        eq(automationRules.enabled, true),
        isNull(automationRules.pausedReason),
        isNull(automationRules.deletedAt),
      ),
    )
    .all()
}

/** Enabled schedule rules, for the scheduler tick. */
/**
 * Enabled, unpaused form-submission rules that hear one form (AUE-002): the ones naming it,
 * plus workspace rules that listen to every form (no formId). The live dispatch and the
 * backfill read the same set, so a rule never fires in one path and hides in the other.
 */
export function listRulesForForm(
  formId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): AutomationRuleRow[] {
  return db
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.workspaceId, workspaceId),
        eq(automationRules.triggerKind, 'form_submitted'),
        eq(automationRules.enabled, true),
        isNull(automationRules.pausedReason),
        isNull(automationRules.deletedAt),
        sql`(json_extract(${automationRules.trigger}, '$.formId') is null or json_extract(${automationRules.trigger}, '$.formId') = ${formId})`,
      ),
    )
    .all()
}

export function listScheduleRules(db: LearningHubDB = getDb()): AutomationRuleRow[] {
  return db
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.triggerKind, 'schedule'),
        eq(automationRules.enabled, true),
        isNull(automationRules.pausedReason),
        isNull(automationRules.deletedAt),
      ),
    )
    .all()
}

/** Replace a rule's definition. Editing clears a failure pause: the author fixed it. */
export function updateRule(
  id: string,
  draft: unknown,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): AutomationRuleRow | null {
  const cur = getRule(id, db)
  if (!cur) return null
  const d = checkDraft(draft)
  db.update(automationRules)
    .set({
      name: d.name,
      description: d.description,
      triggerKind: d.trigger.type,
      triggerEvent: d.trigger.type === 'event' ? d.trigger.event : '',
      trigger: d.trigger as unknown as Record<string, unknown>,
      conditions: d.conditions as unknown as Record<string, unknown>[],
      actions: d.actions as unknown as Record<string, unknown>[],
      autoPause: d.autoPause ?? cur.autoPause,
      pausedReason: cur.pausedReason === 'failures' ? null : cur.pausedReason,
      updatedAt: now,
    })
    .where(eq(automationRules.id, id))
    .run()
  return getRule(id, db)
}

/** A person turns a rule on or off. Turning on clears any system pause (they chose to). */
export function setEnabled(
  id: string,
  enabled: boolean,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): AutomationRuleRow | null {
  const cur = getRule(id, db)
  if (!cur) return null
  db.update(automationRules)
    .set({
      enabled,
      pausedReason: enabled ? null : cur.pausedReason,
      // Turning on is a re-arm: the failure streak starts again from zero (AFN-002 rule 3).
      ...(enabled ? { streakResetAt: now } : {}),
      updatedAt: now,
    })
    .where(eq(automationRules.id, id))
    .run()
  return getRule(id, db)
}

/** The system pauses a rule with a named reason. One statement: disabled and reasoned. */
export function pauseRule(
  id: string,
  reason: PausedReason,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): void {
  db.update(automationRules)
    .set({ enabled: false, pausedReason: reason, updatedAt: now })
    .where(eq(automationRules.id, id))
    .run()
}

export function deleteRule(id: string, db: LearningHubDB = getDb(), now = Date.now()): boolean {
  const r = db
    .update(automationRules)
    .set({ deletedAt: now, enabled: false, updatedAt: now })
    .where(and(eq(automationRules.id, id), isNull(automationRules.deletedAt)))
    .run()
  return r.changes > 0
}

/** Pause every rule a leaving member owns, and report how many (AUE-001 rule 5). */
export function pauseRulesOfOwner(
  workspaceId: string,
  ownerId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): number {
  const r = db
    .update(automationRules)
    .set({ enabled: false, pausedReason: 'owner-left', updatedAt: now })
    .where(
      and(
        eq(automationRules.workspaceId, workspaceId),
        eq(automationRules.ownerId, ownerId),
        isNull(automationRules.deletedAt),
      ),
    )
    .run()
  return r.changes
}

/** Give a rule to a new owner. It stays paused until that person turns it on. */
export function reassignRule(
  id: string,
  ownerId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): AutomationRuleRow | null {
  const cur = getRule(id, db)
  if (!cur) return null
  db.update(automationRules)
    .set({
      ownerId,
      enabled: false,
      pausedReason: cur.pausedReason === 'owner-left' ? null : cur.pausedReason,
      updatedAt: now,
    })
    .where(eq(automationRules.id, id))
    .run()
  return getRule(id, db)
}

export function setLastSlot(id: string, slotAt: number, db: LearningHubDB = getDb()): void {
  db.update(automationRules).set({ lastSlotAt: slotAt }).where(eq(automationRules.id, id)).run()
}

// ─── Date watcher (ADT-001) ──────────────────────────────────────────────────

/** Enabled, unpaused date watcher rules. */
export function listDateRules(db: LearningHubDB = getDb()): AutomationRuleRow[] {
  return db
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.triggerKind, 'date_field'),
        eq(automationRules.enabled, true),
        isNull(automationRules.pausedReason),
        isNull(automationRules.deletedAt),
      ),
    )
    .all()
}

/** The `response|day` keys this rule has already fired for. */
export function firedDateKeys(ruleId: string, db: LearningHubDB = getDb()): Set<string> {
  const rows = db
    .select()
    .from(automationDateFires)
    .where(eq(automationDateFires.ruleId, ruleId))
    .all()
  return new Set(rows.map((r) => `${r.responseId}|${r.day}`))
}

/**
 * Claim one fire. True for the first claimer, false when this (rule, response, day) has
 * fired already, so two overlapping ticks cannot both run it.
 */
export function claimDateFire(
  ruleId: string,
  responseId: string,
  day: string,
  at: number,
  db: LearningHubDB = getDb(),
): boolean {
  const res = db
    .insert(automationDateFires)
    .values({ ruleId, responseId, day, firedAt: at })
    .onConflictDoNothing()
    .run()
  return res.changes > 0
}

// ─── Runs ────────────────────────────────────────────────────────────────────

/**
 * Claim a run. Returns the new row, or null when this (rule, source) already ran. The
 * unique index decides, so two workers racing on one event cannot both win.
 */
export function claimRun(
  input: {
    ruleId: string
    workspaceId: string
    sourceId: string
    /** 'live' for a triggered run, 'backfill' for a one-time history run (ARH-001 rule 3). */
    kind?: 'live' | 'backfill'
    depth?: number
    now?: number
  },
  db: LearningHubDB = getDb(),
): AutomationRunRow | null {
  const row: AutomationRunRow = {
    id: newId('run'),
    ruleId: input.ruleId,
    workspaceId: input.workspaceId,
    runKey: runKey(input.ruleId, input.sourceId),
    sourceId: input.sourceId,
    status: 'running',
    kind: input.kind ?? 'live',
    depth: input.depth ?? 0,
    attempt: 1,
    nextAttemptAt: null,
    steps: [],
    plan: [],
    error: null,
    startedAt: input.now ?? Date.now(),
    finishedAt: null,
  }
  const r = db.insert(automationRuns).values(row).onConflictDoNothing().run()
  return r.changes > 0 ? row : null
}

/** Keep the rendered actions on the run so a retry replays exactly what was planned. */
export function setRunPlan(runId: string, plan: unknown[], db: LearningHubDB = getDb()): void {
  db.update(automationRuns)
    .set({ plan: plan as Record<string, unknown>[] })
    .where(eq(automationRuns.id, runId))
    .run()
}

/** Every run key a rule has recorded: the backfill planner's duplicate set. */
export function runKeysFor(ruleId: string, db: LearningHubDB = getDb()): Set<string> {
  return new Set(
    db
      .select({ k: automationRuns.runKey })
      .from(automationRuns)
      .where(eq(automationRuns.ruleId, ruleId))
      .all()
      .map((r) => r.k),
  )
}

export function hasRun(ruleId: string, sourceId: string, db: LearningHubDB = getDb()): boolean {
  return (
    db
      .select({ id: automationRuns.id })
      .from(automationRuns)
      .where(eq(automationRuns.runKey, runKey(ruleId, sourceId)))
      .get() !== undefined
  )
}

/**
 * Record how a run ended. A retryable failure keeps the run open with `next_attempt_at`;
 * anything else closes it. `retryAt` null with a failed result is final.
 */
export function finishRun(
  runId: string,
  result: RunResult,
  opts: { retryAt?: number | null; now?: number } = {},
  db: LearningHubDB = getDb(),
): void {
  const now = opts.now ?? Date.now()
  const retrying = result.outcome !== 'success' && result.retryable && opts.retryAt != null
  const failedStep = result.steps.find((s) => s.outcome === 'failed')
  db.update(automationRuns)
    .set({
      status: retrying ? 'retrying' : result.outcome,
      steps: result.steps as unknown as Record<string, unknown>[],
      error: failedStep?.message ?? null,
      nextAttemptAt: retrying ? (opts.retryAt ?? null) : null,
      finishedAt: retrying ? null : now,
      attempt: sql`${automationRuns.attempt} + ${retrying ? 1 : 0}`,
    })
    .where(eq(automationRuns.id, runId))
    .run()
}

/** Runs due for a retry attempt. */
/**
 * How long a claimed run stays out of the due set. A sweep that claims a run and then dies
 * mid-execution leaves it due again when the lease ends, so the retry is not lost; the cost is
 * that an execution longer than the lease can be claimed by a second sweep, which is why the
 * lease is minutes rather than seconds.
 */
export const RUN_CLAIM_LEASE_MS = 5 * 60_000

/**
 * Claim a due run before executing it (L7). True only for the caller that moved the row, so an
 * overlapping sweep or a second process runs nothing. The transition here is a lease on
 * `next_attempt_at`; `finishRun` replaces it with the real next attempt (or null) when the
 * execution ends.
 */
export function claimDueRun(runId: string, now: number, db: LearningHubDB = getDb()): boolean {
  return claimDueRetryRow(
    db,
    automationRuns,
    runId,
    { status: 'retrying', nextAttemptAt: now + RUN_CLAIM_LEASE_MS },
    now,
  )
}

export function dueRetries(now: number, db: LearningHubDB = getDb()): AutomationRunRow[] {
  return db
    .select()
    .from(automationRuns)
    .where(and(eq(automationRuns.status, 'retrying'), lte(automationRuns.nextAttemptAt, now)))
    .orderBy(asc(automationRuns.nextAttemptAt))
    .all()
}

export function listRuns(
  ruleId: string,
  limit = 50,
  db: LearningHubDB = getDb(),
): AutomationRunRow[] {
  return db
    .select()
    .from(automationRuns)
    .where(eq(automationRuns.ruleId, ruleId))
    .orderBy(desc(automationRuns.startedAt))
    .limit(Math.min(200, Math.max(1, limit)))
    .all()
}

/**
 * Consecutive failed runs at the head of a rule's history (AUE-005 rule 9). A success
 * ends the streak. The caller pauses the rule when it passes the threshold.
 */
export function consecutiveFailures(ruleId: string, db: LearningHubDB = getDb()): number {
  // Runs from before the last re-arm do not count (AFN-002 rule 3): turning a paused rule
  // back on starts its streak at zero instead of re-pausing it on the next failure.
  const since = getRule(ruleId, db)?.streakResetAt ?? 0
  const recent = db
    .select({ status: automationRuns.status })
    .from(automationRuns)
    .where(and(eq(automationRuns.ruleId, ruleId), gte(automationRuns.startedAt, since)))
    .orderBy(desc(automationRuns.startedAt))
    .limit(50)
    .all()
  let n = 0
  for (const r of recent) {
    if (r.status === 'failed') n += 1
    // A condition miss is a counted run but neither a failure nor a success: it leaves the streak alone.
    else if (r.status === 'running' || r.status === 'retrying' || r.status === 'skipped') continue
    else break
  }
  return n
}

/**
 * Record a run the plan's monthly quota refused (AUE-009 rule 5). Deliberately a separate table from
 * the run rows: the quota counts runs, so a refused run that wrote a run row would count itself.
 */
export function recordRunDrop(
  input: {
    workspaceId: string
    ruleId: string
    runKey: string
    /** ISO start of the calendar month the meter window uses. */
    periodStart: string
    reason?: 'plan_quota'
    /** Why the quota refused: over the cap, or a cap that could not be read. */
    code?: 'over_cap' | 'limit_unreadable'
    now?: number
  },
  db: LearningHubDB = getDb(),
): AutomationRunDropRow | null {
  const row: AutomationRunDropRow = {
    id: newId('drop'),
    workspaceId: input.workspaceId,
    ruleId: input.ruleId,
    runKey: input.runKey,
    periodStart: input.periodStart,
    reason: input.reason ?? 'plan_quota',
    code: input.code ?? 'over_cap',
    createdAt: input.now ?? Date.now(),
  }
  // One drop per run key: the same event dispatched twice is one dropped run, not two.
  const r = db.insert(automationRunDrops).values(row).onConflictDoNothing().run()
  return r.changes > 0 ? row : null
}

/** The drops recorded for one workspace in one period, oldest first. */
export function dropsInPeriod(
  workspaceId: string,
  periodStart: string,
  db: LearningHubDB = getDb(),
): AutomationRunDropRow[] {
  return db
    .select()
    .from(automationRunDrops)
    .where(
      and(
        eq(automationRunDrops.workspaceId, workspaceId),
        eq(automationRunDrops.periodStart, periodStart),
      ),
    )
    .orderBy(asc(automationRunDrops.createdAt))
    .all()
}

/**
 * A run whose conditions did not match. It started, so it counts (AUE-009 rule 1): the row is
 * written already finished with status `skipped`. Returns null for a duplicate, which is not
 * counted because the unique run key never inserts a second row.
 */
export function recordSkippedRun(
  input: { ruleId: string; workspaceId: string; sourceId: string; now?: number },
  db: LearningHubDB = getDb(),
): AutomationRunRow | null {
  const at = input.now ?? Date.now()
  const row: AutomationRunRow = {
    id: newId('run'),
    ruleId: input.ruleId,
    workspaceId: input.workspaceId,
    runKey: runKey(input.ruleId, input.sourceId),
    sourceId: input.sourceId,
    status: 'skipped',
    kind: 'live',
    depth: 0,
    attempt: 1,
    nextAttemptAt: null,
    steps: [],
    plan: [],
    error: null,
    startedAt: at,
    finishedAt: at,
  }
  const r = db.insert(automationRuns).values(row).onConflictDoNothing().run()
  return r.changes > 0 ? row : null
}

/** Runs counted for the plan meter: rows started this calendar month, skipped condition misses included, drops never. */
export function countRunsSince(
  workspaceId: string,
  since: number,
  db: LearningHubDB = getDb(),
): number {
  return (
    db
      .select({ n: sql<number>`count(*)` })
      .from(automationRuns)
      .where(
        and(
          eq(automationRuns.workspaceId, workspaceId),
          sql`${automationRuns.startedAt} >= ${since}`,
        ),
      )
      .get()?.n ?? 0
  )
}
