/**
 * Backfill: when a rule meets history (spec 14.124, ARH-001).
 *
 * Enabling a rule arms it for future triggers only - existing responses never fire it on
 * their own, because a bulk surprise is the owner's choice, not the engine's to inflict
 * (rule 1). The enable screen offers one deliberate, counted backfill instead. This module
 * is the planning half: given the rule and the sources that already exist, it says which
 * match, which already ran (idempotent: the run key is rule + source, so a retry or a
 * re-click never doubles a send, rule 3), and which the rule's own quota refuses (rule 4:
 * run what fits, say what remains, never borrow from next period).
 *
 * Only form-submission rules have a history to meet: stored responses are the sources.
 * Event rules fire on moments that were never stored, and time-triggered rules have no
 * backfill at all - their first fire is their first scheduled moment (rule 5). `canBackfill`
 * is the one place that states it.
 *
 * The sample (ARH-002) renders from the OLDEST matching source through the same `planRun`
 * the real send uses, never a second renderer, so what the confirm shows is what the first
 * send delivers.
 */
import { conditionsHold } from './conditions'
import { AutomationError, type AutomationRule } from './model'
import { type RunGuard } from './limits'
import { planRun, type PlannedAction } from './runner'

/** One existing record the backfill considers: a stored form response on this host. */
export interface BackfillSource {
  /** Stable id; with the rule id it forms the idempotency key, so retries dedupe. */
  id: string
  /** The trigger data the rule's conditions and templates read, e.g. `{ payload: values }`. */
  data: Record<string, unknown>
  /** When the record came in; the sample renders from the oldest match (ARH-002 rule 1). */
  createdAt: string
}

export interface BackfillRunPlan {
  sourceId: string
  actions: PlannedAction[]
}

export interface BackfillPlan {
  /** Existing sources matching the rule's conditions. */
  matched: number
  /** Matched and not yet run, within the quota cut: what one confirm will send. */
  runnable: BackfillRunPlan[]
  /** Matched but already run under the same key: a re-click sends nothing twice. */
  duplicates: number
  /** Matched but refused by the rule's own quota: stated, never silently borrowed. */
  remaining: number
  /** The oldest match rendered as it will arrive (ARH-002), when any source matched. */
  sample?: { sourceId: string; actions: PlannedAction[] }
}

/** Rule 5: only a form-submission rule has a stored history it can meet. */
export function canBackfill(rule: AutomationRule): boolean {
  return rule.trigger.type === 'form_submitted'
}

/** Throw unless the rule has a history to meet; the route turns this into a 422. */
export function assertBackfillable(rule: AutomationRule): void {
  if (!canBackfill(rule))
    throw new AutomationError(
      'backfill_unavailable',
      'Only a rule that fires on a form submission can run over existing responses',
    )
}

/**
 * Plan one backfill. `seen` holds the run keys already recorded (from the run table), and
 * `guard` is the rule's own quota guard; both come from the host. Pure: nothing runs here.
 */
export function planBackfill(
  rule: AutomationRule,
  sources: readonly BackfillSource[],
  opts: { seen?: ReadonlySet<string>; guard?: RunGuard; now: number },
): BackfillPlan {
  assertBackfillable(rule)
  const matching = sources.filter((s) => conditionsHold(rule.conditions, s.data))
  const plan: BackfillPlan = { matched: matching.length, runnable: [], duplicates: 0, remaining: 0 }
  // The sample is the oldest match rendered by the real planner (ARH-002 rules 1-2).
  const oldest = [...matching].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
  if (oldest) {
    const planned = planRun(rule, { sourceId: oldest.id, data: oldest.data }, { now: opts.now })
    if (planned.status === 'ready') plan.sample = { sourceId: oldest.id, actions: planned.actions }
  }
  for (const s of matching) {
    const planned = planRun(
      rule,
      { sourceId: s.id, data: s.data },
      {
        now: opts.now,
        ...(opts.seen ? { seen: opts.seen } : {}),
        ...(opts.guard ? { guard: opts.guard } : {}),
      },
    )
    if (planned.status === 'ready') plan.runnable.push({ sourceId: s.id, actions: planned.actions })
    else if (planned.status === 'skipped' && planned.reason === 'duplicate') plan.duplicates++
    else if (planned.status === 'refused') plan.remaining++
  }
  return plan
}
