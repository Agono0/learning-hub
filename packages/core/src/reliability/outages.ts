/**
 * What counts as an outage, and what does not (spec 22.15, REL-1702).
 *
 * An outage is defined before it happens, so a budget is not argued about during an incident. The
 * core actions are a fixed list (rule 2), and a failure outside that list is not an outage even when
 * something is broken. Planned maintenance is excluded only when it was announced at least 24 hours
 * ahead, and the exclusion is recorded (rule 3). One user's failure is not an outage; a fault
 * affecting a stated share of requests is (rule 4). A partial failure that leaves the core actions
 * working is a degradation, counted separately and not against the availability budget (rule 5). An
 * outage ends when the surface has met its target for a stated period, not when someone declares it
 * over (rule 6).
 */

export const CORE_ACTIONS = ['sign-in', 'load-planner', 'start-session', 'submit-review'] as const
export type CoreAction = (typeof CORE_ACTIONS)[number]

/** Proposal: the share of requests that makes a fault an outage rather than a bad minute. */
export const OUTAGE_MIN_AFFECTED_SHARE = 0.05
/** Proposal: how long a surface must be healthy before the outage ends. */
export const RECOVERY_HOLD_MINUTES = 15
/** Proposal: how far ahead planned maintenance must be announced to be excluded. */
export const MAINTENANCE_NOTICE_HOURS = 24

export interface OutageInput {
  readonly surface: string
  readonly startedAt: string
  readonly affectedRequests: number
  readonly totalRequests: number
  /** True when a listed core action could not complete at all. */
  readonly coreActionFailed: boolean
  /** When the maintenance was announced, if this window is planned maintenance. */
  readonly maintenanceAnnouncedAt?: string
  readonly incidentRef?: string
}

export type OutageVerdict = 'outage' | 'degradation' | 'not-an-outage' | 'excluded-maintenance'

export interface OutageDecision {
  readonly verdict: OutageVerdict
  /** Only an outage spends the availability budget. A degradation is counted on its own. */
  readonly spendsAvailabilityBudget: boolean
  readonly affectedShare: number
  readonly reason: string
}

const HOUR_MS = 60 * 60 * 1000

/** Rules 2 to 5: decide before the record is written, from numbers rather than from impressions. */
export function classifyFailure(input: OutageInput): OutageDecision {
  const share = input.totalRequests > 0 ? input.affectedRequests / input.totalRequests : 0

  if (input.maintenanceAnnouncedAt) {
    const notice = Date.parse(input.startedAt) - Date.parse(input.maintenanceAnnouncedAt)
    if (notice >= MAINTENANCE_NOTICE_HOURS * HOUR_MS) {
      return {
        verdict: 'excluded-maintenance',
        spendsAvailabilityBudget: false,
        affectedShare: share,
        reason: `planned maintenance announced ${Math.round(notice / HOUR_MS)} hours ahead`,
      }
    }
  }

  if (input.coreActionFailed) {
    return {
      verdict: 'outage',
      spendsAvailabilityBudget: true,
      affectedShare: share,
      reason: 'a core action could not complete',
    }
  }

  if (share >= OUTAGE_MIN_AFFECTED_SHARE) {
    return {
      verdict: 'outage',
      spendsAvailabilityBudget: true,
      affectedShare: share,
      reason: `a share of requests failed at or above the stated bar`,
    }
  }

  if (input.affectedRequests > 0) {
    return {
      verdict: 'degradation',
      spendsAvailabilityBudget: false,
      affectedShare: share,
      reason: 'a feature degraded while the core actions kept working',
    }
  }

  return {
    verdict: 'not-an-outage',
    spendsAvailabilityBudget: false,
    affectedShare: 0,
    reason: 'nothing failed',
  }
}

export interface OutageRecord {
  readonly id: string
  readonly surface: string
  readonly startedAt: string
  readonly affectedShare: number
  readonly kind: 'outage' | 'degradation'
  readonly incidentRef?: string
}

export function openOutage(
  decision: OutageDecision,
  input: OutageInput,
  id: string,
): OutageRecord | null {
  if (decision.verdict !== 'outage' && decision.verdict !== 'degradation') return null
  return {
    id,
    surface: input.surface,
    startedAt: input.startedAt,
    affectedShare: decision.affectedShare,
    kind: decision.verdict,
    incidentRef: input.incidentRef,
  }
}

/**
 * Rule 6: the outage ends by measurement. `healthySince` is when the surface last started meeting
 * its target, so the record closes only once the hold period has passed.
 */
export function closesOutage(input: {
  readonly record: OutageRecord
  readonly healthySince: string
  readonly now: string
}): boolean {
  const healthyMs = Date.parse(input.now) - Date.parse(input.healthySince)
  return healthyMs >= RECOVERY_HOLD_MINUTES * 60 * 1000
}
