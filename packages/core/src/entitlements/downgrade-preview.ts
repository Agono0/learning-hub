/**
 * Downgrade preview (DGL-002, spec 15.15): before a downgrade is confirmed,
 * the owner sees which areas will go over, by how much, and what stops
 * working — with the numbers in front of them.
 *
 * Everything here is derived from current usage and the two plans' limit
 * values at the moment the preview is shown (rule 6); nothing is stored.
 * The confirmation itself is the billing path's (BIL-002) and is out of
 * scope here: this module produces the sheet, the order, the sentences and
 * the owner-check shape, so a later billing slice has nothing to re-decide.
 */

import { LIMITS } from '../plans/limits'
import { resolveEntitlements, type PlanId } from '../plans/resolve'

/** One constrained area on the preview sheet (rule 1). */
export interface DowngradePreviewArea {
  limitKey: string
  /** Same unit the usage screen uses (rule 1, USE-001). */
  unit: string
  usage: number
  newLimit: number
  difference: number
}

/** Stated order: seats, then storage, then anything that stops a public page (rule 2). */
const ORDER: Record<string, number> = {
  workspace_seats: 0,
  hosted_storage_bytes: 1,
  published_pages: 2,
}

function orderOf(limitKey: string): number {
  return ORDER[limitKey] ?? 3
}

/** What the preview states, as data the screen renders (rules 3, 4, 5, 7). */
export interface DowngradePreview {
  fromPlan: PlanId
  toPlan: PlanId
  /** Only the areas the new plan constrains below current usage, ordered (rule 2). */
  constrained: DowngradePreviewArea[]
  /** What stops working, one sentence per area, never an icon (rule 3). */
  stops: string[]
  /** What stays, stated (rule 4). */
  stays: string[]
  /** When the change takes effect and which period that is (rule 7). */
  effective: { at: string; periodLabel: string }
  /** Only an owner can confirm; others see the reason (rule 5). */
  confirm: { ownerOnly: true; reason: string }
  /** Usage snapshot time; a confirm against newer usage must re-show differences (rule 6). */
  generatedAt: string
}

const STAYS = [
  'Reading, search and export keep working.',
  'Deletion keeps working and is the recommended way back under a limit.',
  'Already-published pages keep working for their visitors.',
]

/** One "what stops" sentence per constrained area (rule 3). */
function stopSentence(area: DowngradePreviewArea): string {
  switch (area.limitKey) {
    case 'workspace_seats':
      return `Inviting or accepting new members stops at ${area.newLimit} seats (${area.usage} today).`
    case 'hosted_storage_bytes':
      return `New uploads and sync growth stop at the storage limit; local work continues.`
    case 'published_pages':
      return `Publishing new pages stops; your ${area.usage} published pages stay up.`
    case 'automation_runs_monthly':
      return `Automations pause once the monthly run count is reached.`
    case 'ai_requests_monthly':
      return `AI requests stop at the monthly limit until the cycle resets.`
    default:
      return `New ${area.limitKey} stops at ${area.newLimit} ${area.unit}.`
  }
}

/**
 * Build the preview sheet. `usageByLimit` carries current counts for the
 * metered limits; unmeasured limits are skipped (a meter with no data is not
 * "over", USE-001 rule 5). `effective` comes from the billing path (period
 * end for a scheduled downgrade, BIL-002) and is stated, not guessed here.
 */
export function buildDowngradePreview(opts: {
  fromPlan: PlanId
  toPlan: PlanId
  usageByLimit: Readonly<Record<string, number>>
  effective: { at: string; periodLabel: string }
  now: string
}): DowngradePreview {
  if (Number.isNaN(Date.parse(opts.now))) throw new Error('preview needs a valid clock')
  const target = resolveEntitlements({ planId: opts.toPlan, now: opts.now })
  const constrained: DowngradePreviewArea[] = []
  for (const def of LIMITS) {
    const value = target.limits[def.key]
    // Resolved sets carry Infinity for the unlimited sentinel (ENT-002).
    if (value === undefined || value === Number.POSITIVE_INFINITY) continue
    const usage = opts.usageByLimit[def.key]
    if (usage === undefined) continue
    if (usage > value) {
      constrained.push({
        limitKey: def.key,
        unit: def.unit,
        usage,
        newLimit: value,
        difference: usage - value,
      })
    }
  }
  constrained.sort((a, b) => orderOf(a.limitKey) - orderOf(b.limitKey))
  return {
    fromPlan: opts.fromPlan,
    toPlan: opts.toPlan,
    constrained,
    stops: constrained.map(stopSentence),
    stays: STAYS,
    effective: opts.effective,
    confirm: {
      ownerOnly: true,
      reason: 'Only the workspace owner can confirm a plan change.',
    },
    generatedAt: opts.now,
  }
}

/**
 * The rule-6 check: whether usage moved between the preview and the confirm.
 * The billing path calls this with the preview's snapshot and fresh usage;
 * any difference means the sheet is shown again rather than silently
 * committed.
 */
export function usageChangedSincePreview(
  preview: DowngradePreview,
  usageByLimit: Readonly<Record<string, number>>,
): boolean {
  for (const area of preview.constrained) {
    if (usageByLimit[area.limitKey] !== area.usage) return true
  }
  return false
}
