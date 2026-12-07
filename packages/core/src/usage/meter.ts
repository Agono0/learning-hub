/**
 * Usage meters (USE-001, spec 15.3).
 *
 * Each metered limit has exactly one meter, and the meter list is checked
 * against the limit table at startup: a limit without a meter, or a meter
 * for a retired limit, fails the build (rules 9 and 10). A meter counts
 * events as they happen and never recomputes on read (rule 3); its value is
 * monotonic within its window except for a recorded correction (rule 4,
 * USE-005). A meter with no data yet reads "not measured", not a confident
 * zero (rule 5).
 *
 * Each counting rule is prose a person can read, kept next to the meter so a
 * test can pin the pair (rule 2).
 */

import { LIMITS, getLimit, meterStateAt, type LimitUnit, type MeterState } from '../plans/limits'
import type { WindowKind } from './window'

export interface MeterSpec {
  /** The limit this meter measures; must exist in the limit table. */
  limitKey: string
  unit: LimitUnit
  window: WindowKind
  /** For rolling-days windows. */
  rollingDays?: number
  /** The counting rule in prose (rule 2); a test pins each pair. */
  countingRule: string
  /** True when the value is per member as well as per workspace (USE-004). */
  perMember: boolean
}

/**
 * The live meters, one per metered limit. `trial_days` is configuration,
 * not usage, so it is marked un-metered in the limit table and has no row
 * here; {@link checkMetersCoverLimits} proves the two lists agree.
 */
export const METERS: readonly MeterSpec[] = [
  {
    limitKey: 'ai_requests_monthly',
    unit: 'requests',
    window: 'calendar-month',
    countingRule:
      'counts each hosted AI request that was served; a request refused for a bad input is not counted (USE-001 rule 7)',
    perMember: true,
  },
  {
    limitKey: 'hosted_storage_bytes',
    unit: 'bytes',
    window: 'level',
    countingRule:
      'bytes of hosted content, attachments, version history and stored export bundles included; counted on write and on delete (PLN-006); a level with no reset (USE-002 rule 7)',
    perMember: false,
  },
  {
    limitKey: 'published_pages',
    unit: 'count',
    window: 'level',
    countingRule:
      'hosted pages that currently exist; publishing an existing page again does not change the count (USE-001 rule 8)',
    perMember: false,
  },
  {
    limitKey: 'automation_runs_monthly',
    unit: 'requests',
    window: 'calendar-month',
    countingRule: 'automation runs served in the calendar month',
    perMember: false,
  },
  {
    limitKey: 'saved_search_runs_monthly',
    unit: 'requests',
    window: 'calendar-month',
    countingRule:
      'saved-search runs served in the calendar month; a run the cap refused never counts',
    perMember: false,
  },
  {
    limitKey: 'workspace_seats',
    unit: 'seats',
    window: 'level',
    countingRule: 'billable members right now, per the one counting function (ENT-004)',
    perMember: true,
  },
]

/** Look up a meter by its limit key. */
export function getMeter(limitKey: string): MeterSpec | null {
  return METERS.find((meter) => meter.limitKey === limitKey) ?? null
}

/**
 * Startup check (rules 9 and 10): every metered limit has a meter, every
 * meter measures a live limit, and the units match (rule 1). Throws with the
 * full list of disagreements so one boot shows them all.
 */
export function checkMetersCoverLimits(): void {
  const problems: string[] = []
  for (const limit of LIMITS) {
    if (limit.metered === false) continue
    const meter = getMeter(limit.key)
    if (!meter) problems.push(`limit "${limit.key}" has no meter`)
    else if (meter.unit !== limit.unit) {
      problems.push(`meter "${limit.key}" has unit ${meter.unit}, the limit says ${limit.unit}`)
    }
  }
  for (const meter of METERS) {
    const limit = getLimit(meter.limitKey)
    if (!limit) problems.push(`meter "${meter.limitKey}" measures a retired or unknown limit`)
  }
  if (problems.length > 0) {
    throw new Error(`meter/limit mismatch:\n- ${problems.join('\n- ')}`)
  }
}

/** A meter reading for the UI and for enforcement. */
export interface MeterReading {
  limitKey: string
  /** Null when nothing was ever recorded: the UI says "not measured" (rule 5). */
  value: number | null
  measured: boolean
  state: MeterState
  window: { start: string; end: string | null; timeZone: string }
}

/**
 * Build the reading the UI shows. `rawValue` is the stored row's value, or
 * null when the meter has no row for this window yet.
 */
export function meterReading(
  spec: MeterSpec,
  rawValue: number | null,
  plan: 'free' | 'paid',
  window: { start: string; end: string | null; timeZone: string },
): MeterReading {
  const limit = getLimit(spec.limitKey)
  const measured = rawValue !== null
  const value = rawValue ?? 0
  return {
    limitKey: spec.limitKey,
    value: measured ? value : null,
    measured,
    state: limit ? meterStateAt(value, limit, plan) : 'under',
    window,
  }
}
