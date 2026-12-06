/**
 * Remedial pause wording (spec 16.89 RMP-002).
 *
 * The check route answers honestly: a concept with no edges and a concept whose prerequisites have
 * no practice data both come back with `result: null` and a `message`. The panel only rendered
 * `result`, so those two answers showed an empty card that looked like a hang, and it never showed
 * the prerequisite figures the route already sends. These helpers own the words and the counts.
 */

import type { MessageParams } from '@learning-hub/core/i18n/index'
import '../ui/lane-catalogs/subsets/src-lib--remedial-panel'

/** The translator's `t`: the words come from the catalog, so the panel speaks the interface language. */
export type Translate = (key: string, params?: MessageParams) => string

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
export function formatMastery(masteryPct: number | null, t: Translate): string {
  if (masteryPct === null) return t('curriculum.remedial.noData')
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
export function verdictSentence(
  input: { blocked: boolean; coverage: PrereqCoverage },
  t: Translate,
): string {
  if (input.blocked) return t('curriculum.remedial.pause')
  const { withData, total, noData } = input.coverage
  if (noData === 0) return t('curriculum.remedial.clear')
  return t('curriculum.remedial.partial', { withData, total, noData })
}

/** The one-line summary for a prerequisite row. */
export function prereqLine(prereq: PrereqRow, t: Translate): string {
  const attempts = t('curriculum.remedial.attempts', { count: prereq.attempts })
  return `${formatMastery(prereq.masteryPct, t)} · ${attempts}`
}
