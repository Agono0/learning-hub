/**
 * Remedial pause wording (spec 16.89 RMP-002).
 *
 * The check route answers honestly: a concept with no edges and a concept whose prerequisites have
 * no practice data both come back with `result: null` and a `message`. The panel only rendered
 * `result`, so those two answers showed an empty card that looked like a hang, and it never showed
 * the prerequisite figures the route already sends. These helpers own the words and the counts.
 */

export interface PrereqRow {
  name: string
  /** A fraction rounded to two decimals despite the name, or null when nothing was practiced. */
  masteryPct: number | null
  attempts: number
}

export interface PrereqCoverage {
  withData: number
  total: number
  noData: number
}

/** "72%" for a real figure, "no data" when nothing has been practiced yet. */
export function formatMastery(masteryPct: number | null): string {
  if (masteryPct === null) return 'no data'
  return `${Math.round(masteryPct * 100)}%`
}

/** How much of the prerequisite set actually has practice data behind it. */
export function prereqCoverage(prereqs: readonly PrereqRow[]): PrereqCoverage {
  const withData = prereqs.filter((p) => p.masteryPct !== null).length
  return { withData, total: prereqs.length, noData: prereqs.length - withData }
}

/**
 * The verdict line. A clear verdict on a partial set says so, because "clear" from one practiced
 * prerequisite out of two would otherwise read as a full answer.
 */
export function verdictSentence(input: { blocked: boolean; coverage: PrereqCoverage }): string {
  if (input.blocked) return 'Pause recommended'
  const { withData, total, noData } = input.coverage
  if (noData === 0) return 'Clear to proceed'
  const verb = noData === 1 ? 'has' : 'have'
  return `Clear on ${withData} of ${total} (${noData} ${verb} no data)`
}

/** The one-line summary for a prerequisite row. */
export function prereqLine(prereq: PrereqRow): string {
  const attempts = prereq.attempts === 1 ? '1 attempt' : `${prereq.attempts} attempts`
  return `${formatMastery(prereq.masteryPct)} · ${attempts}`
}
