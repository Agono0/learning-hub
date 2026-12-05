/**
 * Grandfathering (LIM-002, spec 15.10): when a limit is lowered, workspaces
 * already over the new value keep the old value until a stated date. Nothing
 * they stored is ever deleted to fit the new limit (rule: DGL-001 rule 3).
 *
 * The mechanism is deliberately not a special case in the resolver: a
 * grandfathered workspace holds an ordinary entitlement grant (ENT-002
 * rule 6) whose key is the limit, whose value is the OLD limit, and whose
 * expiry is the stated end date (rule 1). The resolver's existing
 * grant-with-expiry path applies it, so there is one resolution code path.
 *
 * Invariants:
 * - Eligibility is computed once, on the effective date, from usage at that
 *   instant, and the computation travels in the grant's reason so a dispute
 *   can be traced (rules 2 and 8). A workspace that grows over the new limit
 *   later is NOT grandfathered retroactively.
 * - During the period the workspace is held at its old ceiling, not given
 *   unlimited room (rule 3): the grant value is the old limit, and writes
 *   beyond it refuse through the ordinary ENT-003 path.
 * - A raise grandfathers nobody (rule 10); {@link computeGrandfatherGrants}
 *   returns an empty list and the caller records that absence.
 * - A workspace that upgrades past the old value keeps working without
 *   waiting for the grant to end (rule 7): the resolver takes the best
 *   applicable value, so a higher plan limit already wins over the grant.
 */

import type { LimitValue } from './limits'
import { UNLIMITED } from './limits'

/** A workspace's usage of one limit at the effective date. */
export interface GrandfatherCandidate {
  workspaceId: string
  /** Usage at the effective date, in the limit's unit. */
  usageAtEffectiveDate: number
}

/** The grant produced for one grandfathered workspace. */
export interface GrandfatherGrant {
  workspaceId: string
  /** Limit key the grant overrides. */
  key: string
  /** The OLD limit value; the workspace is held at this ceiling (rule 3). */
  value: LimitValue
  /** Trace of the computation that produced the grant (rule 8). */
  reason: string
  /** Who ran the change (operator id); stored on the grant row. */
  author: string
  /** The stated end date; the new limit applies from this instant (rule 4). */
  expiresAt: string
}

export interface GrandfatherComputation {
  limitKey: string
  oldValue: LimitValue
  newValue: LimitValue
  effectiveDate: string
  endDate: string
  author: string
}

/**
 * True when the change lowers the limit. UNLIMITED is above every finite
 * value; UNLIMITED -> UNLIMITED is not a change.
 */
export function isLowering(oldValue: LimitValue, newValue: LimitValue): boolean {
  if (oldValue === UNLIMITED) return newValue !== UNLIMITED
  if (newValue === UNLIMITED) return false
  return newValue < oldValue
}

/**
 * Compute the grandfather grants for a limit change. Pure: the db layer
 * supplies the candidates (usage read once at the effective date) and
 * persists the returned grants; the computation itself never touches
 * storage, so the "computed once, recorded" rule (rule 2) is testable
 * without a database.
 *
 * Returns an empty list for a raise (rule 10) or when nobody is over the new
 * value; the caller records the absence so a later question has an answer
 * (LIM-003 rule 4).
 */
export function computeGrandfatherGrants(
  computation: GrandfatherComputation,
  candidates: GrandfatherCandidate[],
): GrandfatherGrant[] {
  const { limitKey, oldValue, newValue, effectiveDate, endDate, author } = computation
  if (!isLowering(oldValue, newValue)) return []
  if (Number.isNaN(Date.parse(endDate))) {
    throw new Error(`grandfather period for "${limitKey}" needs a stated end date`)
  }
  if (Date.parse(endDate) <= Date.parse(effectiveDate)) {
    throw new Error(`grandfather end date for "${limitKey}" must be after the effective date`)
  }
  return candidates
    .filter((candidate) => candidate.usageAtEffectiveDate > (newValue as number))
    .map((candidate) => ({
      workspaceId: candidate.workspaceId,
      key: limitKey,
      value: oldValue,
      reason:
        `grandfathered on ${effectiveDate}: usage ${candidate.usageAtEffectiveDate} was over ` +
        `the new ${limitKey} limit ${String(newValue)}; held at the old ${String(oldValue)} ` +
        `until ${endDate}`,
      author,
      expiresAt: endDate,
    }))
}

/**
 * Where a workspace stands at `now` with respect to a grandfather grant:
 * - `held`: the grant is live; the workspace is held at its old ceiling.
 * - `ended-over`: the end date passed and usage is still over the new limit;
 *   the affected kind is now read-only, and the message must name the date
 *   and the cleanup path (rule 4). Nothing is deleted (rule 5).
 * - `ended-under`: the workspace got back under in time; the state cleared.
 */
export type GrandfatherState =
  | { kind: 'held'; grant: GrandfatherGrant }
  | { kind: 'ended-over'; grant: GrandfatherGrant; usage: number; newValue: LimitValue }
  | { kind: 'ended-under'; grant: GrandfatherGrant }

export function grandfatherState(
  grant: GrandfatherGrant,
  usageNow: number,
  newValue: LimitValue,
  now: string,
): GrandfatherState {
  if (Date.parse(now) < Date.parse(grant.expiresAt)) return { kind: 'held', grant }
  if (newValue !== UNLIMITED && usageNow > newValue) {
    return { kind: 'ended-over', grant, usage: usageNow, newValue }
  }
  return { kind: 'ended-under', grant }
}
