/**
 * Counts contract (spec 22/21 REL-2303).
 *
 * A feature that claims to be observable must say which counts it exposes and
 * where each one comes from. The view is built from samples the feature
 * supplies; a count the contract promises but the feature did not supply is
 * reported as missing, never rendered as a zero. Silence must not look like
 * success.
 */

export const COUNT_UNITS = ['count', 'ms', 'bytes', 'ratio'] as const
export type CountUnit = (typeof COUNT_UNITS)[number]

export interface CountDefinition {
  /** A snake_case token, unique inside the feature. */
  readonly name: string
  readonly unit: CountUnit
  /** One sentence a non-engineer can read. */
  readonly description: string
  /** Where the number is read from, e.g. a table or a function. */
  readonly source: string
}

export interface CountsContract {
  readonly feature: string
  readonly counts: readonly CountDefinition[]
}

export type CountProblemCode = 'bad_feature' | 'bad_name' | 'duplicate' | 'bad_unit' | 'no_source'

export interface CountProblem {
  field: string
  code: CountProblemCode
  detail?: string
}

const FEATURE_PATTERN = /^[a-z][a-z0-9-]{1,39}$/
const COUNT_NAME_PATTERN = /^[a-z][a-z0-9_]{0,39}$/

/** Validate a contract; a bad one throws at import time. */
export function defineCounts(feature: string, counts: readonly CountDefinition[]): CountsContract {
  const problems = validateCountsContract({ feature, counts })
  if (problems.length > 0) {
    const first = problems[0]!
    throw new Error(`Counts contract "${feature}" is invalid: ${first.code} on ${first.field}`)
  }
  return Object.freeze({ feature, counts: Object.freeze([...counts]) })
}

/** Problems in a contract, empty when it is usable. */
export function validateCountsContract(contract: CountsContract): CountProblem[] {
  const problems: CountProblem[] = []
  if (!FEATURE_PATTERN.test(contract.feature)) {
    problems.push({ field: 'feature', code: 'bad_feature' })
  }
  if (contract.counts.length === 0) {
    problems.push({
      field: 'counts',
      code: 'bad_name',
      detail: 'a contract declares at least one count',
    })
  }
  const seen = new Set<string>()
  for (const c of contract.counts) {
    if (!COUNT_NAME_PATTERN.test(c.name)) problems.push({ field: c.name, code: 'bad_name' })
    if (seen.has(c.name)) problems.push({ field: c.name, code: 'duplicate' })
    seen.add(c.name)
    if (!COUNT_UNITS.includes(c.unit)) problems.push({ field: c.name, code: 'bad_unit' })
    if (!c.source || c.source.trim().length < 3) problems.push({ field: c.name, code: 'no_source' })
  }
  return problems
}

export interface CountSample {
  readonly name: string
  readonly value: number
  readonly at: string
}

export interface CountsViewEntry {
  readonly name: string
  readonly unit: CountUnit
  readonly value: number
}

export interface CountsView {
  readonly feature: string
  /** The newest sample time used, or null when the feature supplied nothing. */
  readonly at: string | null
  readonly counts: readonly CountsViewEntry[]
  /** Names the contract promises and the feature did not supply. */
  readonly missing: readonly string[]
  /** Samples that match no definition, reported so a rename cannot go unseen. */
  readonly unknown: readonly string[]
}

/**
 * Build the view a page or a check reads. Counts are ordered as the contract
 * declares them, and every promised count appears either with a value or in
 * `missing`.
 */
export function buildCountsView(
  contract: CountsContract,
  samples: readonly CountSample[],
): CountsView {
  const byName = new Map<string, CountSample>()
  for (const s of samples) {
    const previous = byName.get(s.name)
    if (!previous || s.at > previous.at) byName.set(s.name, s)
  }
  const declared = new Set(contract.counts.map((c) => c.name))
  const counts: CountsViewEntry[] = []
  const missing: string[] = []
  let newest: string | null = null
  for (const c of contract.counts) {
    const sample = byName.get(c.name)
    if (!sample || !Number.isFinite(sample.value)) {
      missing.push(c.name)
      continue
    }
    counts.push({ name: c.name, unit: c.unit, value: sample.value })
    if (!newest || sample.at > newest) newest = sample.at
  }
  const unknown = [...byName.keys()].filter((name) => !declared.has(name)).sort()
  return { feature: contract.feature, at: newest, counts, missing, unknown }
}
