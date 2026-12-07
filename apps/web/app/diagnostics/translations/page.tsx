/**
 * Diagnostics > Translations. Runs the message lint (FMT-004) over every English message in the
 * whole catalog and hands the result to the report. It also lists the lanes whose Arabic half lacks keys the English half has,
 * and the sources that carry interface copy in a mechanism this page cannot lint (#2587): the report
 * says which mechanisms it does not read, so its coverage number is not read as the whole tree's.
 *
 * This is a server component on purpose. The whole English catalog (the legacy keys plus every lane)
 * is too large to ship to a reader, which is why no ordinary route imports it. Here it is read once,
 * on the server or at build time for the static export, and only the short result crosses to the
 * browser. The lint is run on the English text: the Arabic catalog is its own chunk and is checked by
 * the parity scripts.
 */
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { blockingIssues, lintMessage } from '@learning-hub/core/i18n/message-lint'
import {
  TranslationLintReport,
  type LaneCoverage,
  type LintFinding,
} from '@/components/diagnostics/TranslationLintReport'
import { UNCHECKED_COPY_SOURCES } from '@/components/diagnostics/unchecked-copy'

/** How many findings the page lists. The count above the list is always the full count. */
const LISTED = 40

export default function TranslationsDiagnosticsPage() {
  const errors: LintFinding[] = []
  let errorCount = 0
  let warningCount = 0
  const keys = Object.keys(en)
  for (const key of keys) {
    const issues = lintMessage('en', en[key] ?? '')
    if (issues.length === 0) continue
    const blocking = blockingIssues(issues)
    warningCount += issues.length - blocking.length
    errorCount += blocking.length
    for (const issue of blocking) {
      if (errors.length < LISTED) errors.push({ key, rule: issue.rule, message: issue.message })
    }
  }
  // Arabic coverage per lane, from the generated lane list that holds both halves of every lane.
  // Only this server page reads it, so the Arabic half never reaches a browser.
  const lanes: LaneCoverage[] = Object.entries(LANE_FILES)
    .map(([lane, maps]) => {
      const english = Object.keys(maps.en)
      const missing = english.filter((key) => maps.ar[key] === undefined).length
      return { lane, keys: english.length, missing }
    })
    .filter((row) => row.missing > 0)
    .sort((a, b) => b.missing - a.missing)
  return (
    <TranslationLintReport
      lanes={lanes}
      laneCount={Object.keys(LANE_FILES).length}
      total={keys.length}
      errorCount={errorCount}
      warningCount={warningCount}
      findings={errors}
      unchecked={UNCHECKED_COPY_SOURCES}
    />
  )
}
