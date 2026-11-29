/**
 * Limit-approaching warnings (LMT-001, spec 15.24): when metered usage
 * crosses a stated share of its plan limit, the workspace gets a warning
 * whose number is the same count USE-001 reports (rule 2).
 *
 * Invariants:
 * - Thresholds are stated shares of the limit, per limit, and each fires at
 *   most once per billing cycle per workspace (rule 1). Firing is decided on
 *   the metering path (rule 6): the db layer calls {@link decideWarnings}
 *   with the count it just wrote, so a warning can never lag by more than
 *   one write. There is no separate poller.
 * - A limit that is unlimited for the plan never warns (rule 3). A usage
 *   that crosses two thresholds at once fires only the higher one (rule 3).
 * - Usage that drops back below a threshold resets it for the cycle, so
 *   approaching again warns again (rule 4); {@link decideWarnings} therefore
 *   also returns the thresholds to RESET, and the db layer deletes those
 *   rows in the same transaction as the meter write.
 * - The warning sentence names the limit, the count, the limit and the
 *   share, and links to the usage screen (rule 5). It is built once here as
 *   reviewed product copy (LIM-003 rule 7's sibling), not generated per
 *   send.
 */

import { UNLIMITED, type LimitValue } from '../plans/limits'

/** A stated threshold: fires when usage reaches `share` of the limit. */
export interface WarningThreshold {
  /** Share of the limit, 0 < share <= 1 (1 is the wall itself). */
  share: number
}

/**
 * The stated thresholds per limit (rule 1). One email per limit per cycle is
 * LMT-003's; the thresholds are shared. 0.8 matches the near band the meter
 * states expose (USE-003).
 */
export const WARNING_THRESHOLDS: Readonly<Record<string, readonly WarningThreshold[]>> = {
  ai_requests_monthly: [{ share: 0.8 }, { share: 1 }],
  hosted_storage_bytes: [{ share: 0.8 }, { share: 1 }],
  published_pages: [{ share: 0.8 }, { share: 1 }],
  automation_runs_monthly: [{ share: 0.8 }, { share: 1 }],
  workspace_seats: [{ share: 0.8 }, { share: 1 }],
}

/** A threshold that should fire now. */
export interface WarningFire {
  limitKey: string
  threshold: WarningThreshold
  /** The USE-001 count at firing time; the warning shows this number (rule 2). */
  usage: number
  limit: number
  /** One sentence: limit, count, limit and share (rule 5). */
  sentence: string
}

/** The outcome of one metering-path evaluation. */
export interface WarningDecision {
  /** At most one fire per write (rule 3: only the higher crossed threshold). */
  fire: WarningFire | null
  /** Thresholds below the new usage whose fired rows should be reset (rule 4). */
  resetShares: number[]
}

/** The warning sentence (rule 5); kept in one place for copy review. */
export function warningSentence(
  limitKey: string,
  usage: number,
  limit: number,
  share: number,
): string {
  const percent = Math.round(share * 100)
  return (
    `You have used ${usage} of ${limit} on ${limitKey} — ${percent}% of your plan. ` +
    'See your usage or plans to stay ahead of the limit.'
  )
}

/**
 * Decide what a new meter reading does to the warning state. Pure: the db
 * layer passes the just-written usage, the plan's limit value, and the
 * shares already fired this cycle (read from `limit_warnings`); it persists
 * the fire row and deletes the reset rows in the same transaction as the
 * meter write (rule 6).
 *
 * `alreadyFired` carries the shares with a live row this cycle. A threshold
 * at or below the new usage that is not yet fired is a candidate; only the
 * highest candidate fires (rule 3). Thresholds above the new usage that ARE
 * fired are returned for reset (rule 4).
 */
export function decideWarnings(opts: {
  limitKey: string
  usage: number
  limitValue: LimitValue
  alreadyFired: readonly number[]
}): WarningDecision {
  const { limitKey, usage, limitValue, alreadyFired } = opts
  if (limitValue === UNLIMITED) return { fire: null, resetShares: [] }
  const limit = limitValue
  const thresholds = WARNING_THRESHOLDS[limitKey] ?? []
  // A lower threshold never fires after a higher one already did for this
  // cycle (rule 1's no-spam intent): usage at 110 must not produce an 80%
  // warning when the 100% one already fired.
  const maxFired = alreadyFired.length === 0 ? 0 : Math.max(...alreadyFired)
  const crossed = thresholds
    .filter(
      (t) => usage >= t.share * limit && !alreadyFired.includes(t.share) && t.share > maxFired,
    )
    .sort((a, b) => b.share - a.share)
  const fire =
    crossed.length === 0
      ? null
      : {
          limitKey,
          threshold: crossed[0]!,
          usage,
          limit,
          sentence: warningSentence(limitKey, usage, limit, crossed[0]!.share),
        }
  const resetShares = alreadyFired.filter((share) => usage < share * limit)
  return { fire, resetShares }
}

/** Dismissal is per member, per threshold, per cycle (LMT-002 rule 3). */
export interface WarningDismissal {
  workspaceId: string
  memberId: string
  limitKey: string
  share: number
  cycle: string
  dismissedAt: string
}

/**
 * Whether a fired warning shows for a member (LMT-002): a dismissal hides
 * exactly that threshold; a higher threshold firing later is new information
 * and shows (rule 3). At the wall the ENT-004 at-limit state replaces the
 * banner (rule 4), so a share-1 fire never renders as a banner.
 */
export function warningVisibleFor(
  fire: WarningFire,
  dismissals: readonly WarningDismissal[],
  memberId: string,
  cycle: string,
): boolean {
  if (fire.threshold.share >= 1) return false
  return !dismissals.some(
    (d) =>
      d.memberId === memberId &&
      d.limitKey === fire.limitKey &&
      d.share === fire.threshold.share &&
      d.cycle === cycle,
  )
}
