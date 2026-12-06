/**
 * Automation dispatcher (lane L7, spec 14.5): turns an event or a schedule slot into runs.
 *
 * The decisions are core's (`planRun`, `executeRun`, the guards); this file adds the stored
 * half: look up the rules, claim each run through the unique run key, execute through a
 * host-supplied executor, record the result, schedule a transient retry, and pause a rule
 * that keeps failing. The executor is injected on purpose: the closed action list is
 * declared in core, but how "create a row" is carried out belongs to the host that owns
 * the services (and their permission checks as the rule owner).
 *
 * Writes made by a run carry `depth + 1` in the subject they raise, which is how a rule
 * that triggers itself through its own write is stopped at depth 5 (AUE-004).
 *
 * What counts as a run (AUE-009 rules 1, 3, 8). The quota counts `automation_runs` rows, so this is
 * the whole definition:
 *   - a run that starts counts, whether it succeeds, fails or parks for a retry;
 *   - a run whose conditions did not match started and counts: it writes a `skipped` row;
 *   - a duplicate (same rule and source id) writes nothing and does not count;
 *   - a disabled or paused rule is not a run and writes nothing;
 *   - a run the depth or rate guard refuses never started: it pauses the rule with the named reason
 *     and writes nothing, so it does not count (a guard refusal is not a park);
 *   - a run the quota refuses writes a row in `automation_run_drops` and never a run row, so a drop
 *     can never raise the count it is refused by;
 *   - a retry reuses its row, and a dry run stores nothing.
 *
 * Workspace of an event. The bus events carry no workspace themselves, so it comes from the event:
 * `resolveEventWorkspace` (repos/event-workspace) reads it from the row the payload names, since a
 * webhook endpoint carries its workspace, and answers with the install's own workspace for the
 * personal events that name nothing workspace-scoped. The runtime passes that value as
 * `singleWorkspace`, so an enabled event rule stored under any other workspace fails the dispatch
 * loudly rather than never firing. Without that option a rule outside the event's workspace is
 * skipped, which is what the request paths (form submit, inbound hook) rely on.
 */
import {
  MAX_ATTEMPTS,
  RunGuard,
  backoffMs,
  runKey as runKeyOf,
  executeRun,
  nextFireAfter,
  dueDateFires,
  missedFire,
  upcomingDateFires,
  type DateFieldTrigger,
  planRun,
  type ActionExecutor,
  type ExecContext,
  type PlannedAction,
  type RunResult,
  type AutomationRule,
  type RuleAction,
  type RuleCondition,
  type Schedule,
  type Trigger,
  type TriggerSubject,
  planBackfill,
  type BackfillSource,
} from '@learning-hub/core/automations'
import { getDb, type LearningHubDB } from './client'
import { formSubmissions, type AutomationRuleRow } from './schema'
import { getForm } from './repos/forms'
import { asc, eq, sql } from 'drizzle-orm'
import * as repo from './repos/automations'
import { afterFailedRun } from './repos/automation-health'

/** Consecutive failed runs before a rule with auto-pause on is paused (AUE-005 rule 9). */
export const FAILURE_PAUSE_THRESHOLD = 5

/** One process-wide guard; counters are in memory by design (restart forgives, never loops). */
export const defaultGuard = new RunGuard()

/** Stored row to the core shape. */
export function toRule(r: AutomationRuleRow): AutomationRule {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    ownerId: r.ownerId,
    name: r.name,
    description: r.description,
    enabled: r.enabled,
    trigger: r.trigger as unknown as Trigger,
    conditions: r.conditions as unknown as RuleCondition[],
    actions: r.actions as unknown as RuleAction[],
    ...(r.pausedReason ? { pausedReason: r.pausedReason as AutomationRule['pausedReason'] } : {}),
    autoPause: r.autoPause,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

/**
 * A workspace's own monthly run cap, resolved by the caller that owns entitlements.
 *
 * `limit` is null ONLY when the plan says in so many words that runs are not capped (the
 * `unlimited` sentinel, which a resolved set carries as Infinity). A limit table that has no
 * `automation_runs_monthly` key is `unreadable: true`: the engine refuses the run and records a drop
 * with code `limit_unreadable`, because a cap that cannot be read must not read as permission.
 */
export interface RunQuota {
  limit: number | null
  /** True when the plan's limit for runs could not be read. Refuses every run. */
  unreadable?: boolean
  /** ISO start of the meter's calendar month: the same window the usage screen reads. */
  periodStart: string
  /** ISO moment the window resets, so a banner can name the date. */
  resetAt: string | null
}

/**
 * Resolves a workspace's run quota. Required on DispatchOptions on purpose: an optional resolver
 * with a permissive default is the fail-open shape that let every plan check see null for months,
 * so the compiler is made to find every caller instead of a default silently allowing the run.
 */
export type RunQuotaResolver = (workspaceId: string) => RunQuota

/** No cap. Explicit at the call site, for a caller with no plan to enforce. */
export const noRunQuota: RunQuotaResolver = () => ({
  limit: null,
  periodStart: new Date(0).toISOString(),
  resetAt: null,
})

/** An enabled event rule sits in a workspace other than the one the server runs (see header). */
export class WorkspaceMismatchError extends Error {
  constructor(
    readonly ruleId: string,
    readonly ruleWorkspaceId: string,
    readonly serverWorkspaceId: string,
  ) {
    super(
      `automation rule ${ruleId} belongs to workspace "${ruleWorkspaceId}" but this server dispatches events for "${serverWorkspaceId}" only`,
    )
    this.name = 'WorkspaceMismatchError'
  }
}

/**
 * Resolve each workspace's quota once per dispatch, not once per rule: the resolver reads the
 * workspace's entitlements, and a 30-rule workspace would otherwise do 30 of those per event.
 */
function withQuotaOnce(o: DispatchOptions): DispatchOptions {
  const seen = new Map<string, RunQuota>()
  return {
    ...o,
    runQuota: (workspaceId) => {
      let q = seen.get(workspaceId)
      if (!q) {
        q = o.runQuota(workspaceId)
        seen.set(workspaceId, q)
      }
      return q
    },
  }
}

export interface DispatchOptions {
  executor: ActionExecutor
  /** Required, never defaulted: see {@link RunQuotaResolver}. */
  runQuota: RunQuotaResolver
  /** The one workspace this server dispatches events for; see the header. */
  singleWorkspace?: string
  guard?: RunGuard
  now?: number
  random?: () => number
}

export interface DispatchSummary {
  ran: number
  skipped: number
  refused: number
  /** Refused by the workspace's monthly run quota (AUE-009 rule 5), recorded as a drop. */
  dropped: number
  failed: number
}

/** The run context an executor gets: the rule's own workspace and owner, nothing wider. */
function ctxOf(row: AutomationRuleRow): ExecContext {
  return { workspaceId: row.workspaceId, ruleId: row.id, ownerId: row.ownerId }
}

/**
 * The claim-time quota check (AUE-009 rules 5 to 7). A run the period's cap refuses is recorded as a
 * drop and never as a run: the cap counts run rows (rule 8), so a refused run that wrote one would
 * count itself and the count would climb by exactly the thing it exists to stop. The rule is left
 * enabled and nothing is deleted (rule 7); the drop carries the workspace, the period, the rule and
 * the run key, which is also where "tell the owner once per period" counts from.
 */
function refuseOverQuota(
  row: AutomationRuleRow,
  runKey: string,
  o: DispatchOptions,
  db: LearningHubDB,
  now: number,
): boolean {
  const quota = o.runQuota(row.workspaceId)
  let code: 'over_cap' | 'limit_unreadable'
  if (quota.unreadable) code = 'limit_unreadable'
  else if (quota.limit === null) return false
  else if (repo.countRunsSince(row.workspaceId, Date.parse(quota.periodStart), db) < quota.limit)
    return false
  else code = 'over_cap'
  repo.recordRunDrop(
    {
      workspaceId: row.workspaceId,
      ruleId: row.id,
      runKey,
      periodStart: quota.periodStart,
      reason: 'plan_quota',
      code,
      now,
    },
    db,
  )
  return true
}

/** Run one rule against one subject. Returns the outcome word for the summary. */
async function runOne(
  row: AutomationRuleRow,
  subject: TriggerSubject,
  o: DispatchOptions,
  db: LearningHubDB,
): Promise<'ran' | 'skipped' | 'refused' | 'dropped' | 'failed'> {
  const now = o.now ?? Date.now()
  const rule = toRule(row)
  const plan = planRun(rule, subject, {
    now,
    guard: o.guard ?? defaultGuard,
    seen: repo.hasRun(rule.id, subject.sourceId, db)
      ? new Set([runKeyOf(rule.id, subject.sourceId)])
      : new Set(),
  })
  if (plan.status === 'skipped') {
    // A condition miss is a run that started, so it counts (AUE-009 rule 1): it writes a skipped
    // row, after the same quota check a live run gets. A disabled rule and a duplicate are not runs.
    if (plan.reason !== 'conditions') return 'skipped'
    const key = runKeyOf(rule.id, subject.sourceId)
    if (refuseOverQuota(row, key, o, db, now)) return 'dropped'
    repo.recordSkippedRun(
      { ruleId: rule.id, workspaceId: rule.workspaceId, sourceId: subject.sourceId, now },
      db,
    )
    return 'skipped'
  }
  if (plan.status === 'refused') {
    // The rule is paused with the named reason, so the owner sees why (AUE-004 rule 4).
    repo.pauseRule(rule.id, plan.reason, db, now)
    return 'refused'
  }
  if (refuseOverQuota(row, runKeyOf(rule.id, subject.sourceId), o, db, now)) return 'dropped'
  const run = repo.claimRun(
    {
      ruleId: rule.id,
      workspaceId: rule.workspaceId,
      sourceId: subject.sourceId,
      depth: subject.depth ?? 0,
      now,
    },
    db,
  )
  if (!run) return 'skipped'
  repo.setRunPlan(run.id, plan.actions, db)
  const result = await executeRun(plan.actions, o.executor, ctxOf(row))
  const next = result.retryable ? backoffMs(run.attempt + 1, o.random) : null
  const retryAt = next === null || run.attempt >= MAX_ATTEMPTS ? null : now + next
  repo.finishRun(run.id, result, { retryAt, now }, db)
  if (result.outcome === 'success') return 'ran'
  if (
    retryAt === null &&
    rule.autoPause !== false &&
    repo.consecutiveFailures(rule.id, db) >= FAILURE_PAUSE_THRESHOLD
  )
    repo.pauseRule(rule.id, 'failures', db, now)
  // A run that failed for good: tell the owner once per streak, and once more if paused.
  if (retryAt === null) afterFailedRun(rule.id, db, now)
  return 'failed'
}

/**
 * An event happened in a workspace. Runs every enabled rule for it, one after another so a
 * rule's runs stay serialised, and returns counts for logs and tests.
 */
export async function dispatchEvent(
  event: {
    type: string
    workspaceId: string
    sourceId: string
    payload: Record<string, unknown>
    objectKey?: string
    depth?: number
  },
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<DispatchSummary> {
  o = withQuotaOnce(o)
  const out: DispatchSummary = { ran: 0, skipped: 0, refused: 0, dropped: 0, failed: 0 }
  const subject: TriggerSubject = {
    sourceId: event.sourceId,
    data: { event: event.type, payload: event.payload },
    ...(event.objectKey ? { objectKey: event.objectKey } : {}),
    ...(event.depth !== undefined ? { depth: event.depth } : {}),
  }
  for (const row of repo.listRulesForEvent(event.type, db)) {
    if (row.workspaceId !== event.workspaceId) {
      if (o.singleWorkspace !== undefined && row.workspaceId !== o.singleWorkspace)
        throw new WorkspaceMismatchError(row.id, row.workspaceId, o.singleWorkspace)
      continue
    }
    const r = await runOne(row, subject, o, db)
    out[r] += 1
  }
  return out
}

/**
 * A form response was recorded (AUE-002's form trigger). Runs the workspace's enabled
 * form-submission rules for that form, one run per rule per response under the usual
 * idempotency key, so the live fire and a later backfill never double each other. The
 * subject is exactly the backfill's shape - `{ payload: values, meta }` - so a condition
 * means the same thing on both paths. A duplicate submission fires nothing: only the
 * caller's 'created' branch reaches here.
 */
export async function dispatchFormSubmission(
  input: {
    formId: string
    workspaceId: string
    submission: {
      id: string
      createdAt: string
      values: Record<string, unknown>
      /** EMB-004 rule 2: a single-question answer, marked so a rule that wants
       * a whole response can tell the difference. */
      partial?: boolean
    }
  },
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<DispatchSummary> {
  o = withQuotaOnce(o)
  const out: DispatchSummary = { ran: 0, skipped: 0, refused: 0, dropped: 0, failed: 0 }
  const subject: TriggerSubject = {
    sourceId: input.submission.id,
    objectKey: `form:${input.formId}`,
    data: {
      payload: input.submission.values,
      meta: {
        formId: input.formId,
        responseId: input.submission.id,
        submittedAt: input.submission.createdAt,
        ...(input.submission.partial ? { partial: true } : {}),
      },
    },
  }
  for (const row of repo.listRulesForForm(input.formId, input.workspaceId, db)) {
    const r = await runOne(row, subject, o, db)
    out[r] += 1
  }
  return out
}

/**
 * Scheduler tick. For each enabled schedule rule: if a slot fell due since the last one
 * handled, fire ONE run for the latest slot (a long outage never produces a burst,
 * AUE-002 rule 5) and remember it. A rule seen for the first time starts from `now`, so
 * enabling a rule never fires for the past.
 */
export async function tickSchedules(
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<DispatchSummary> {
  o = withQuotaOnce(o)
  const now = o.now ?? Date.now()
  const out: DispatchSummary = { ran: 0, skipped: 0, refused: 0, dropped: 0, failed: 0 }
  for (const row of repo.listScheduleRules(db)) {
    const schedule = (row.trigger as unknown as { schedule: Schedule }).schedule
    const since = row.lastSlotAt ?? row.updatedAt
    const slot = missedFire(schedule, since, now)
    if (slot === null) continue
    repo.setLastSlot(row.id, slot, db)
    const r = await runOne(
      row,
      { sourceId: `slot:${slot}`, data: { schedule: { slot, at: new Date(slot).toISOString() } } },
      o,
      db,
    )
    out[r] += 1
  }
  return out
}

/**
 * Date watcher pass (ADT-001). For each enabled date rule, read the form's responses and
 * the form's zone, ask the pure evaluator which fires are due, claim each in the fired
 * table (the primary key makes it once-only) and run the rule with the response as the
 * subject. Fires are only for the future: the rule's own start (`updatedAt`) bounds them.
 * Event: `automation.date_trigger.fired` is carried in the subject for the run log.
 */
export async function tickDateWatchers(
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<DispatchSummary> {
  o = withQuotaOnce(o)
  const now = o.now ?? Date.now()
  const out: DispatchSummary = { ran: 0, skipped: 0, refused: 0, dropped: 0, failed: 0 }
  for (const row of repo.listDateRules(db)) {
    const watch = watcherInputs(row, db)
    if (!watch) continue
    const due = dueDateFires({
      trigger: watch.trigger,
      zone: watch.zone,
      rows: watch.rows,
      fired: repo.firedDateKeys(row.id, db),
      watchingSince: row.updatedAt,
      now,
    })
    for (const d of due) {
      if (!repo.claimDateFire(row.id, d.rowId, d.day, now, db)) continue
      const r = await runOne(
        row,
        {
          sourceId: `date:${d.rowId}:${d.day}`,
          data: {
            event: 'automation.date_trigger.fired',
            payload: { responseId: d.rowId, day: d.day, formId: watch.trigger.formId },
          },
        },
        o,
        db,
      )
      out[r] += 1
    }
  }
  return out
}

/** A rule's trigger, the form's zone and its responses as evaluator rows; null if the form is gone. */
export function watcherInputs(row: AutomationRuleRow, db: LearningHubDB = getDb()) {
  const trigger = row.trigger as unknown as DateFieldTrigger
  const form = getForm(trigger.formId, db)
  if (!form) return null
  const zone = (form.settings as { timezone?: string }).timezone ?? 'UTC'
  const rows = db
    .select()
    .from(formSubmissions)
    .where(eq(formSubmissions.formId, trigger.formId))
    .all()
    .map((s) => ({ id: s.id, value: (s.values as Record<string, unknown>)[trigger.field] }))
  return { trigger, zone, rows }
}

/** The next fires of a date rule, for the upcoming list (ADT-002). */
export function upcomingForRule(
  row: AutomationRuleRow,
  now = Date.now(),
  db: LearningHubDB = getDb(),
) {
  if (row.triggerKind !== 'date_field') return { zone: null, fires: [] }
  const w = watcherInputs(row, db)
  if (!w) return { zone: null, fires: [] }
  return {
    zone: w.zone,
    fires: upcomingDateFires({
      trigger: w.trigger,
      zone: w.zone,
      rows: w.rows,
      fired: repo.firedDateKeys(row.id, db),
      watchingSince: row.updatedAt,
      now,
      limit: 10,
    }),
  }
}

/** Next time a schedule rule will fire, for the "next run" label in the list. */
export function nextRunAt(row: AutomationRuleRow, now = Date.now()): number | null {
  if (row.triggerKind !== 'schedule' || !row.enabled || row.pausedReason) return null
  return nextFireAfter((row.trigger as unknown as { schedule: Schedule }).schedule, now)
}

/** Manual run: the owner presses Run on a rule. The source id is unique per press. */
export async function runManually(
  ruleId: string,
  sample: Record<string, unknown>,
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<DispatchSummary | null> {
  const row = repo.getRule(ruleId, db)
  if (!row || row.triggerKind !== 'manual') return null
  const now = o.now ?? Date.now()
  const out: DispatchSummary = { ran: 0, skipped: 0, refused: 0, dropped: 0, failed: 0 }
  const r = await runOne(
    row,
    { sourceId: `manual:${now}:${Math.random().toString(36).slice(2, 8)}`, data: sample },
    o,
    db,
  )
  out[r] += 1
  return out
}

/** Retry runs that are due. Re-plans from the stored rule; the run row is reused. */
export async function retryDueRuns(
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<number> {
  const now = o.now ?? Date.now()
  let n = 0
  for (const run of repo.dueRetries(now, db)) {
    // Claim the run before executing it: a sweep that overlaps this one (or a restart after a
    // crash) reads the same row as due, and the claim is what decides which caller runs it.
    if (!repo.claimDueRun(run.id, now, db)) continue
    const row = repo.getRule(run.ruleId, db)
    if (!row || !row.enabled || row.pausedReason) {
      // The rule was turned off or paused in the meantime: drop the retry (stale-drop).
      repo.finishRun(
        run.id,
        { outcome: 'failed', retryable: false, steps: run.steps as never },
        { now },
        db,
      )
      continue
    }
    // Replay from the first failed step, with the parameters rendered when the run was planned.
    const planned = run.plan as unknown as PlannedAction[]
    const steps = run.steps as unknown as { outcome: string }[]
    // The halting failure is the LAST failed step: earlier ones had continueOnError set.
    const from = Math.max(0, steps.map((s) => s.outcome).lastIndexOf('failed'))
    const actions = planned.slice(from)
    const replay = await executeRun(actions, o.executor, ctxOf(row))
    // Keep the log of the steps before the replay and re-index the replayed ones.
    const result = {
      ...replay,
      outcome: from > 0 && replay.outcome === 'failed' ? ('partial' as const) : replay.outcome,
      steps: [
        ...(run.steps as unknown as RunResult['steps']).slice(0, from),
        ...replay.steps.map((st) => ({ ...st, index: st.index + from })),
      ],
    }
    const next = result.retryable ? backoffMs(run.attempt + 1, o.random) : null
    const retryAt = next === null || run.attempt >= MAX_ATTEMPTS ? null : now + next
    repo.finishRun(run.id, result, { retryAt, now }, db)
    if (result.outcome === 'failed' && retryAt === null) afterFailedRun(run.ruleId, db, now)
    n += 1
  }
  return n
}

/**
 * The stored responses of one form as backfill sources (ARH-001). A response's id is the
 * run's source id, so the rule + response idempotency key dedupes a retry or a re-click
 * (rule 3). Oldest first: the log reads the way history happened, and the sample's oldest
 * match (ARH-002) is the first send. Capped so one confirm never queues an unbounded batch.
 */
const BACKFILL_SOURCE_CAP = 5000

export function backfillSources(formId: string, db: LearningHubDB = getDb()): BackfillSource[] {
  return (
    db
      .select()
      .from(formSubmissions)
      .where(eq(formSubmissions.formId, formId))
      // Ties on the millisecond timestamp break by insertion order (rowid), not by id: ids are random,
      // so ordering on them made "the oldest match" (the enable sample, ARH-002) a coin flip when two
      // responses landed in the same millisecond. The planner's sort is stable, so it keeps this order.
      .orderBy(asc(formSubmissions.createdAt), sql`${formSubmissions}.rowid`)
      .limit(BACKFILL_SOURCE_CAP)
      .all()
      .map((s) => ({
        id: s.id,
        createdAt: s.createdAt,
        data: {
          payload: s.values,
          meta: { formId: s.formId, responseId: s.id, submittedAt: s.createdAt },
        },
      }))
  )
}

export interface BackfillSummary {
  matched: number
  ran: number
  duplicates: number
  /** Matched but over the rule's own quota: stated, never borrowed (rule 4). */
  remaining: number
  /** Refused by the workspace's monthly run quota (AUE-009 rule 5), recorded as a drop. */
  dropped: number
  failed: number
}

/**
 * Plan a rule's backfill without running it (ARH-001 rule 2, ARH-002): the enable screen's
 * count and rendered sample. The rule is planned AS ENABLED, because the offer is part of
 * the enable flow, where the rule is being turned on, and a paused reason belongs to the
 * live engine, not to history the owner is about to send on purpose.
 */
export function planRuleBackfill(
  row: AutomationRuleRow,
  opts: { guard?: RunGuard; now?: number } = {},
  db: LearningHubDB = getDb(),
) {
  const rule = { ...toRule(row), enabled: true }
  delete rule.pausedReason
  return planBackfill(rule, backfillSourcesForRule(row, db), {
    seen: repo.runKeysFor(rule.id, db),
    guard: opts.guard ?? defaultGuard,
    now: opts.now ?? Date.now(),
  })
}

function backfillSourcesForRule(row: AutomationRuleRow, db: LearningHubDB): BackfillSource[] {
  const formId = (row.trigger as { formId?: string }).formId
  return formId ? backfillSources(formId, db) : []
}

/**
 * Run a rule's backfill: one run per matching stored response, claimed under the same run
 * key a live trigger would use and named 'backfill' in the history (rule 3). A refusal is
 * the quota cut (rule 4): it is counted and reported, but it does NOT pause the rule - the
 * rule did nothing wrong; the owner simply asked for more than the period allows.
 */
export async function backfillRule(
  row: AutomationRuleRow,
  o: DispatchOptions,
  db: LearningHubDB = getDb(),
): Promise<BackfillSummary> {
  o = withQuotaOnce(o)
  const now = o.now ?? Date.now()
  const rule = { ...toRule(row), enabled: true }
  delete rule.pausedReason
  const plan = planBackfill(rule, backfillSourcesForRule(row, db), {
    seen: repo.runKeysFor(rule.id, db),
    guard: o.guard ?? defaultGuard,
    now,
  })
  const summary: BackfillSummary = {
    matched: plan.matched,
    ran: 0,
    duplicates: plan.duplicates,
    remaining: plan.remaining,
    dropped: 0,
    failed: 0,
  }
  for (const item of plan.runnable) {
    if (refuseOverQuota(row, runKeyOf(rule.id, item.sourceId), o, db, now)) {
      summary.dropped++
      continue
    }
    const run = repo.claimRun(
      {
        ruleId: rule.id,
        workspaceId: rule.workspaceId,
        sourceId: item.sourceId,
        kind: 'backfill',
        depth: 0,
        now,
      },
      db,
    )
    // Claimed already by a concurrent backfill click: not a send, not an error.
    if (!run) {
      summary.duplicates++
      continue
    }
    repo.setRunPlan(run.id, item.actions, db)
    const result = await executeRun(item.actions, o.executor, ctxOf(row))
    const next = result.retryable ? backoffMs(run.attempt + 1, o.random) : null
    const retryAt = next === null || run.attempt >= MAX_ATTEMPTS ? null : now + next
    repo.finishRun(run.id, result, { retryAt, now }, db)
    if (result.outcome === 'success') {
      summary.ran++
      continue
    }
    summary.failed++
    if (
      retryAt === null &&
      rule.autoPause !== false &&
      repo.consecutiveFailures(rule.id, db) >= FAILURE_PAUSE_THRESHOLD
    )
      repo.pauseRule(rule.id, 'failures', db, now)
    if (retryAt === null) afterFailedRun(rule.id, db, now)
  }
  return summary
}
