/**
 * One reliability target per surface, stated as a budget (spec 22.15, REL-1701).
 *
 * Surfaces are named once (rule 1) and a target is allowed failure time per 30 days, so the budget
 * is a number the team can spend rather than a promise (rule 2). The app never publishes a target as
 * a guarantee (rule 3). A surface with no measurement is listed as unmeasured instead of being given
 * a target nobody can check (rule 4). A target and its measurement source are stored together, so a
 * target without a source is refused (rule 5). A change is recorded with its reason, and a loosened
 * target is flagged in the next review (rule 6). Budgets are per surface and never pooled (rule 7).
 */

export const RELIABILITY_SURFACES = ['web-app', 'api', 'sync', 'notifications'] as const
export type ReliabilitySurface = (typeof RELIABILITY_SURFACES)[number]

export const BUDGET_WINDOW_DAYS = 30

export type TargetKind = 'availability' | 'latency'

export interface ReliabilityTarget {
  readonly surface: ReliabilitySurface
  readonly kind: TargetKind
  /** Allowed failure time inside the 30 day window. Zero is a real target, not a missing one. */
  readonly allowedFailureMinutes: number
  /** Where the number is measured. A target without one is refused. */
  readonly source: string
  readonly setAt: string
  readonly changedReason?: string
}

export type TargetRefusal =
  'unknown-surface' | 'no-source' | 'negative-budget' | 'change-needs-reason'

export type TargetResult =
  | {
      readonly ok: true
      readonly targets: readonly ReliabilityTarget[]
      readonly loosened: boolean
    }
  | { readonly ok: false; readonly reason: TargetRefusal; readonly surface: string }

export function isReliabilitySurface(value: string): value is ReliabilitySurface {
  return (RELIABILITY_SURFACES as readonly string[]).includes(value)
}

/**
 * Rules 5 and 6: store the target with its source, and require a reason when the target changes.
 * A loosened change is reported so the next review sees it without diffing the table.
 */
export function setTarget(
  targets: readonly ReliabilityTarget[],
  input: ReliabilityTarget,
): TargetResult {
  if (!isReliabilitySurface(input.surface)) {
    return { ok: false, reason: 'unknown-surface', surface: input.surface }
  }
  if (input.source.trim().length === 0) {
    return { ok: false, reason: 'no-source', surface: input.surface }
  }
  if (!(input.allowedFailureMinutes >= 0)) {
    return { ok: false, reason: 'negative-budget', surface: input.surface }
  }

  const existing = targets.find(
    (target) => target.surface === input.surface && target.kind === input.kind,
  )
  if (existing && (input.changedReason ?? '').trim().length === 0) {
    return { ok: false, reason: 'change-needs-reason', surface: input.surface }
  }

  const loosened = existing ? input.allowedFailureMinutes > existing.allowedFailureMinutes : false
  const next = [...targets.filter((target) => target !== existing), input]
  return { ok: true, targets: next, loosened }
}

export interface TargetReview {
  /** Surfaces with no target at all, listed rather than given a number (rule 4). */
  readonly untargeted: readonly string[]
  /** Targets whose source is missing, which cannot happen through `setTarget` and is checked anyway. */
  readonly sourceless: readonly string[]
  /** Surfaces whose availability target was loosened since the previous one. */
  readonly loosened: readonly string[]
  /** Rule 3: the internal number is never published as a guarantee to users. */
  readonly publishedAsGuarantee: false
}

export function targetReview(
  targets: readonly ReliabilityTarget[],
  previous: readonly ReliabilityTarget[] = [],
): TargetReview {
  const covered = new Set(targets.map((target) => target.surface))
  const loosened: string[] = []
  for (const target of targets) {
    const before = previous.find(
      (old) => old.surface === target.surface && old.kind === target.kind,
    )
    if (before && target.allowedFailureMinutes > before.allowedFailureMinutes) {
      loosened.push(target.surface)
    }
  }
  return {
    untargeted: RELIABILITY_SURFACES.filter((surface) => !covered.has(surface)),
    sourceless: targets.filter((target) => target.source.trim().length === 0).map((t) => t.surface),
    loosened: [...new Set(loosened)],
    publishedAsGuarantee: false,
  }
}

/** Rule 7: a surface's budget is its own. A quiet surface never lends minutes to a busy one. */
export function budgetFor(
  targets: readonly ReliabilityTarget[],
  surface: ReliabilitySurface,
): number | null {
  const target = targets.find((entry) => entry.surface === surface && entry.kind === 'availability')
  return target ? target.allowedFailureMinutes : null
}
