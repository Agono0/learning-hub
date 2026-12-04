/**
 * Route budgets for the web app (spec 16.40, SPD-003 rule 1, SPD-008 rules 1 to 6).
 *
 * The budget is stated per surface, not per route, because a route is a place a person goes and a
 * surface is the kind of thing they do there: the daily loop, reading, a studio, settings. A new
 * route inherits the budget of the surface it belongs to the moment it is classified, so adding a
 * screen cannot silently spend more than its neighbours.
 *
 * Three rules are load-bearing here, and each exists because the opposite is the easy mistake:
 *
 * 1. **A budget always has a number.** `budgetFor` never returns undefined for a classified surface:
 *    the table ships a default class, so an unclassified route is budgeted at the study number rather
 *    than escaping the check.
 * 2. **Unmeasured is a state, not a pass.** A route with no measurement evaluates to `unmeasured`, and
 *    an unmeasured route is never counted as under budget (SPD-008 rule 1: only measured numbers).
 * 3. **A bad number is not a good number.** A measurement that is not a finite, non-negative number
 *    evaluates to `invalid`. It is not treated as zero: a broken timer reading must not look like the
 *    best result in the report.
 *
 * The table itself lives in `budgets.json` so the CI script (`scripts/check-perf-budget.mjs`) reads the
 * same numbers this module does, with no second copy to drift.
 */
import table from './budgets.json'

/** The kinds of place the app has, as the budget table names them. */
export type SurfaceId =
  'study' | 'reader' | 'studio' | 'scene' | 'settings' | 'admin' | 'auth' | 'other'

export const SURFACE_IDS: readonly SurfaceId[] = [
  'study',
  'reader',
  'studio',
  'scene',
  'settings',
  'admin',
  'auth',
  'other',
]

export interface SurfaceBudget {
  readonly id: SurfaceId
  /** Compressed initial JavaScript for one route, in KB. */
  readonly initialJsKb: number
  readonly why: string
  /** Route prefixes that belong to this surface. A prefix matches on a path boundary. */
  readonly prefixes: readonly string[]
}

export interface BudgetTable {
  readonly version: number
  readonly spec: string
  readonly entries: string
  readonly unit: string
  readonly defaultClass: SurfaceId
  readonly classes: readonly SurfaceBudget[]
}

/** SPD-008 rule 6: a measurement older than this is shown as stale, not as current. */
export const MEASUREMENT_MAX_AGE_DAYS = 30

/**
 * Validate the shipped table. A table is data, and data can be wrong: a duplicated prefix would make
 * classification depend on class order, and a missing default would let an unclassified route escape
 * the budget. Both throw here instead of surfacing as a silent pass later.
 */
export function parseBudgetTable(raw: unknown): BudgetTable {
  const value = raw as Partial<BudgetTable> | null
  if (!value || typeof value !== 'object') throw new Error('perf: budget table is not an object')
  if (typeof value.version !== 'number') throw new Error('perf: budget table has no version')
  if (!Array.isArray(value.classes) || value.classes.length === 0)
    throw new Error('perf: budget table has no classes')
  const defaultClass = value.defaultClass
  if (!defaultClass) throw new Error('perf: budget table has no default class')

  const ids = new Set<string>()
  const prefixes = new Map<string, SurfaceId>()
  for (const entry of value.classes) {
    if (!entry || typeof entry.id !== 'string') throw new Error('perf: class without an id')
    if (ids.has(entry.id)) throw new Error(`perf: class "${entry.id}" appears twice`)
    ids.add(entry.id)
    if (!SURFACE_IDS.includes(entry.id as SurfaceId))
      throw new Error(`perf: class "${entry.id}" is not one of ${SURFACE_IDS.join(', ')}`)
    if (!Number.isFinite(entry.initialJsKb) || entry.initialJsKb <= 0)
      throw new Error(`perf: class "${entry.id}" has no positive budget`)
    for (const prefix of entry.prefixes ?? []) {
      if (!prefix.startsWith('/')) throw new Error(`perf: prefix "${prefix}" does not start with /`)
      const owner = prefixes.get(prefix)
      if (owner)
        throw new Error(`perf: prefix "${prefix}" is claimed by "${owner}" and "${entry.id}"`)
      prefixes.set(prefix, entry.id as SurfaceId)
    }
  }
  if (!ids.has(defaultClass))
    throw new Error(`perf: default class "${defaultClass}" is not in the table`)
  return value as BudgetTable
}

export const BUDGET_TABLE: BudgetTable = parseBudgetTable(table)

const BY_ID = new Map<SurfaceId, SurfaceBudget>(
  BUDGET_TABLE.classes.map((entry) => [entry.id, entry]),
)

/** The budget for a surface. The default class is guaranteed present by `parseBudgetTable`. */
export function budgetFor(surface: SurfaceId): SurfaceBudget {
  const found = BY_ID.get(surface) ?? BY_ID.get(BUDGET_TABLE.defaultClass)
  if (!found) throw new Error(`perf: no budget for "${surface}" and no default`)
  return found
}

export interface Measurement {
  /** Route path the measurement was taken on, such as `/review`. */
  readonly path: string
  /** Compressed initial JavaScript observed for that route, in KB. */
  readonly initialJsKb: number
  /** ISO timestamp of the run. */
  readonly measuredAt: string
  /** Where it was measured: browser and build, such as "Chrome 141, production build". */
  readonly device: string
  /** How it was measured, so the number can be reproduced: the command or the screen. */
  readonly method: string
}

export type VerdictStatus = 'under' | 'over' | 'unmeasured' | 'invalid'

export interface Verdict {
  readonly status: VerdictStatus
  readonly surface: SurfaceId
  readonly budgetKb: number
  /** The measured number, or null when there is nothing usable to report. */
  readonly usedKb: number | null
  /** Budget minus used. Negative when over. Null when unmeasured or invalid. */
  readonly headroomKb: number | null
  /** Used divided by budget. Null when unmeasured or invalid. */
  readonly ratio: number | null
  readonly stale: boolean
  /** One sentence a screen can print as-is, in the shape the rest of the app states facts. */
  readonly detail: string
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

/** `182.4 KB`, and `182 KB` when the tenth is a zero. Used by the screen and the record. */
export function formatKb(kb: number): string {
  if (!Number.isFinite(kb)) return 'not measured'
  const rounded = round1(kb)
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} KB`
}

export function isStale(measurement: Measurement, now: Date): boolean {
  const at = Date.parse(measurement.measuredAt)
  if (!Number.isFinite(at)) return true
  return now.getTime() - at > MEASUREMENT_MAX_AGE_DAYS * 24 * 60 * 60 * 1000
}

/**
 * Compare one measurement against the budget of its surface.
 *
 * `now` is passed in rather than read here so a test can pin the clock and a screen can render the
 * same verdict on the server and on the client.
 */
export function evaluate(
  surface: SurfaceId,
  measurement: Measurement | null | undefined,
  now: Date = new Date(),
): Verdict {
  const budget = budgetFor(surface)
  if (!measurement) {
    return {
      status: 'unmeasured',
      surface,
      budgetKb: budget.initialJsKb,
      usedKb: null,
      headroomKb: null,
      ratio: null,
      stale: false,
      detail: `Not measured against the ${formatKb(budget.initialJsKb)} budget for this surface.`,
    }
  }
  const kb = measurement.initialJsKb
  if (!Number.isFinite(kb) || kb < 0) {
    return {
      status: 'invalid',
      surface,
      budgetKb: budget.initialJsKb,
      usedKb: null,
      headroomKb: null,
      ratio: null,
      stale: false,
      detail: 'The measurement is not a usable number, so it counts as not measured.',
    }
  }
  const headroom = round1(budget.initialJsKb - kb)
  const ratio = budget.initialJsKb === 0 ? null : round1((kb / budget.initialJsKb) * 100) / 100
  const stale = isStale(measurement, now)
  const status: VerdictStatus = kb <= budget.initialJsKb ? 'under' : 'over'
  const detail =
    status === 'under'
      ? `${formatKb(kb)} of ${formatKb(budget.initialJsKb)}, ${formatKb(headroom)} left.`
      : `${formatKb(kb)} of ${formatKb(budget.initialJsKb)}, ${formatKb(Math.abs(headroom))} over.`
  return {
    status,
    surface,
    budgetKb: budget.initialJsKb,
    usedKb: round1(kb),
    headroomKb: headroom,
    ratio,
    stale,
    detail: stale
      ? `${detail} Measured ${measurement.measuredAt}, past the ${MEASUREMENT_MAX_AGE_DAYS}-day mark.`
      : detail,
  }
}

/** Every surface with its budget and the routes that inherit it, for the screen's table. */
export function budgetRows(): Array<{
  surface: SurfaceId
  budgetKb: number
  why: string
  routes: number
}> {
  return BUDGET_TABLE.classes.map((entry) => ({
    surface: entry.id,
    budgetKb: entry.initialJsKb,
    why: entry.why,
    routes: entry.prefixes.length,
  }))
}
