/**
 * Run engine (AUE-003..006, AUE-009; spec 14.5).
 *
 * `planRun` is pure: given a rule and a trigger subject it decides skip or run, builds the
 * run key (so a replayed event never runs twice) and renders each action. `executeRun`
 * walks the planned actions through a host executor, stops on the first permanent failure
 * unless the action says continue, and returns a redacted log. Persistence, queues and the
 * serialisation of runs for one rule belong to the host (db repo + server).
 */
import { sha256Hex } from '../crypto-sync'
import { conditionsHold, readPath, unresolvedPaths } from './conditions'
import { renderTemplate, findAction } from './actions'
import { RunGuard, type GuardVerdict } from './limits'
import { classifyFailure, redactSecrets, type FailureClass } from './retry'
import { isRunnable, type AutomationRule, type PausedReason } from './model'

export interface TriggerSubject {
  /** Stable id of the thing that happened (event id, submission id, slot time). */
  sourceId: string
  /** Fields the conditions and templates read, e.g. `{ payload: {...}, object: {...} }`. */
  data: Record<string, unknown>
  /** The object concerned, for the per-object hourly guard. */
  objectKey?: string
  /** 0 for a person or outside event; parent run depth + 1 when an automation write caused it. */
  depth?: number
}

export interface PlannedAction {
  type: string
  params: Record<string, unknown>
  continueOnError: boolean
  missing: string[]
}

export type RunPlan =
  | { status: 'skipped'; reason: 'disabled' | 'conditions' | 'duplicate' }
  | { status: 'refused'; reason: PausedReason }
  | { status: 'ready'; runKey: string; actions: PlannedAction[]; unresolved: string[] }

/** Run key: one rule and one source event give one run (AUE-003 rule 2). */
export function runKey(ruleId: string, sourceId: string): string {
  return sha256Hex(`${ruleId}\n${sourceId}`)
}

export interface PlanOptions {
  guard?: RunGuard
  now: number
  /** Keys of runs already recorded, for dedupe. */
  seen?: ReadonlySet<string>
}

/** Decide and render without side effects. */
export function planRun(rule: AutomationRule, subject: TriggerSubject, opts: PlanOptions): RunPlan {
  if (!isRunnable(rule)) return { status: 'skipped', reason: 'disabled' }
  const key = runKey(rule.id, subject.sourceId)
  if (opts.seen?.has(key)) return { status: 'skipped', reason: 'duplicate' }
  if (!conditionsHold(rule.conditions, subject.data))
    return { status: 'skipped', reason: 'conditions' }
  if (opts.guard) {
    const v: GuardVerdict = opts.guard.admit(
      rule.id,
      subject.objectKey ?? null,
      subject.depth ?? 0,
      opts.now,
    )
    if (!v.ok) return { status: 'refused', reason: v.reason! }
  }
  const actions: PlannedAction[] = rule.actions.map((a) => {
    const params: Record<string, unknown> = {}
    const missing: string[] = []
    for (const [k, v] of Object.entries(a.params)) {
      if (typeof v === 'string' && findAction(a.type)?.params[k]?.kind === 'text-template') {
        const r = renderTemplate(v, (p) => readPath(subject.data, p))
        params[k] = r.text
        missing.push(...r.missing)
      } else params[k] = v
    }
    return { type: a.type, params, continueOnError: a.continueOnError === true, missing }
  })
  return {
    status: 'ready',
    runKey: key,
    actions,
    unresolved: unresolvedPaths(rule.conditions, subject.data),
  }
}

export interface ActionResult {
  ok: boolean
  /**
   * What the action produced, for the run log and for a later action or a reader of the log
   * (AUA-001 rule 4, AUA-002 rule 8): the id of a created page, row or card, and the small
   * facts needed to open it. Ids only - never a copy of a cell or a message body. The log
   * stores it, so it is redacted exactly like params.
   */
  output?: Record<string, unknown>
  /** Failure detail for the log. */
  error?: { status?: number; code?: string; message: string }
}
/**
 * Who the run is for. An executor that writes (a tag, a message) needs the rule's workspace
 * and owner so it can never touch another workspace's objects. Optional, so a test executor
 * that ignores it still works.
 */
export interface ExecContext {
  workspaceId: string
  ruleId: string
  ownerId: string
}
export type ActionExecutor = (action: PlannedAction, ctx?: ExecContext) => Promise<ActionResult>

export interface StepLog {
  index: number
  type: string
  outcome: 'ok' | 'failed' | 'not-run'
  failure?: FailureClass
  message?: string
  params: unknown
  /** The action's own output on success (see `ActionResult.output`); absent when it made none. */
  output?: Record<string, unknown>
}
export interface RunResult {
  outcome: 'success' | 'partial' | 'failed'
  steps: StepLog[]
  /** True when the first failed step was transient: the host may schedule a retry. */
  retryable: boolean
}

/** Execute a ready plan. Params in the log pass through `redactSecrets`. */
export async function executeRun(
  actions: PlannedAction[],
  exec: ActionExecutor,
  ctx?: ExecContext,
): Promise<RunResult> {
  const steps: StepLog[] = []
  let failed = false
  let retryable = false
  for (const [index, a] of actions.entries()) {
    if (failed) {
      steps.push({ index, type: a.type, outcome: 'not-run', params: redactSecrets(a.params) })
      continue
    }
    let res: ActionResult
    try {
      res = await exec(a, ctx)
    } catch (e) {
      res = {
        ok: false,
        error: { code: 'network', message: e instanceof Error ? e.message : String(e) },
      }
    }
    if (res.ok) {
      steps.push({
        index,
        type: a.type,
        outcome: 'ok',
        params: redactSecrets(a.params),
        ...(res.output ? { output: redactSecrets(res.output) as Record<string, unknown> } : {}),
      })
      continue
    }
    const cls = classifyFailure({
      ...(res.error?.status === undefined ? {} : { status: res.error.status }),
      ...(res.error?.code === undefined ? {} : { code: res.error.code }),
    })
    steps.push({
      index,
      type: a.type,
      outcome: 'failed',
      failure: cls,
      message: res.error?.message ?? 'failed',
      params: redactSecrets(a.params),
    })
    if (!a.continueOnError) {
      failed = true
      retryable = cls === 'transient'
    }
  }
  const anyFailed = steps.some((s) => s.outcome === 'failed')
  const anyOk = steps.some((s) => s.outcome === 'ok')
  return { outcome: !anyFailed ? 'success' : anyOk ? 'partial' : 'failed', steps, retryable }
}

/**
 * Dry run (AUE-009): plan against a sample and report what WOULD happen, running nothing.
 * Reports unresolved condition paths and template placeholders so the author fixes them.
 */
export function dryRun(
  rule: AutomationRule,
  sample: TriggerSubject,
  now: number,
): {
  wouldRun: boolean
  reason?: string
  actions: PlannedAction[]
  unresolved: string[]
} {
  const plan = planRun({ ...rule, enabled: true, pausedReason: undefined as never }, sample, {
    now,
  })
  if (plan.status === 'ready')
    return { wouldRun: true, actions: plan.actions, unresolved: plan.unresolved }
  return { wouldRun: false, reason: plan.reason, actions: [], unresolved: [] }
}
