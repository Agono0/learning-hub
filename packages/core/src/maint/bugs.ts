/**
 * How an accessibility bug is taken in and triaged (MNT-006).
 *
 * A bug report is only useful if it says what a screen reader said, on which platform, with which
 * input. The label is one, the template asks for those facts, triage happens weekly, severity comes
 * from the existing failure-severity scale, and a bug is closed with a test that would have caught it.
 *
 * What it does not do: it does not read an issue tracker. It judges a report and a closure.
 */

/** The one label an accessibility bug carries (rule 1). */
export const BUG_LABEL = 'a11y'

/** The facts the template asks for (rule 2). */
export const BUG_TEMPLATE_FIELDS = [
  'what happened',
  'what should happen',
  'screen reader and version',
  'platform and browser',
  'input method',
  'steps to reproduce',
] as const

/** Severity, from the existing failure-severity scale (rule 4). */
export type BugSeverity = 'blocks' | 'degrades' | 'annoys'

/** A bug report as the tracker holds it. */
export interface BugReport {
  title: string
  body: string
  labels: readonly string[]
  openedAt: number
  severity?: BugSeverity
}

/** Fields the report is missing (rule 2). */
export function missingFields(report: BugReport): string[] {
  const body = report.body.toLowerCase()
  return BUG_TEMPLATE_FIELDS.filter((field) => !body.includes(field.split(' ')[0]!))
}

/** True when the report is labelled for this lane (rule 1). */
export function isLabelled(report: BugReport): boolean {
  return report.labels.includes(BUG_LABEL)
}

/** True when triage is overdue, which it is after a week (rule 3). */
export function triageOverdue(report: BugReport, now: number): boolean {
  const WEEK = 7 * 24 * 60 * 60 * 1000
  return report.severity === undefined && now - report.openedAt > WEEK
}

/**
 * The severity a report implies (rule 4).
 *
 * A bug that makes the feature unusable with a screen reader blocks; one that makes it slower or
 * noisier degrades; anything else annoys. Nothing is scored on a scale of its own.
 */
export function severityFor(signals: {
  unusable: boolean
  extraAnnouncements: boolean
}): BugSeverity {
  if (signals.unusable) return 'blocks'
  if (signals.extraAnnouncements) return 'degrades'
  return 'annoys'
}

/** True when a bug may be closed (rule 5: with a test that would have caught it). */
export function canClose(closure: { testPath: string | null; note: string }): boolean {
  return closure.testPath !== null && closure.testPath.trim() !== '' && closure.note.trim() !== ''
}
