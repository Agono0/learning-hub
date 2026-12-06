/**
 * A shared card's reports (spec 10.108 RCE-001).
 *
 * The publisher's queue groups reports by card, because forty subscribers flagging one wrong answer
 * is one problem, not forty messages. A subscriber sees only their own reports, the queue shows
 * counts without identities, a card update closes the reports it answered, and a dismissal is silent:
 * this is not a messaging product.
 */

export const REPORT_KINDS = ['typo', 'wrong-answer', 'unclear', 'other'] as const
export type ReportKind = (typeof REPORT_KINDS)[number]

export type ReportState = 'open' | 'closedByUpdate' | 'dismissed'

export interface CardReport {
  id: number
  channelId: string
  sourceKey: string
  reporter: string
  kind: ReportKind
  note?: string | null
  state: ReportState
  createdAt: string
  resolvedAt?: string | null
}

export interface ReportGroup {
  sourceKey: string
  /** How many subscribers flagged this card; the publisher's number, not the subscriber's view. */
  count: number
  kinds: ReportKind[]
  latestAt: string
  openIds: number[]
}

/** The publisher's queue: open reports, grouped by card, busiest first (RCE-001.2). */
export function groupOpenReports(reports: CardReport[]): ReportGroup[] {
  const groups = new Map<string, ReportGroup>()
  for (const report of reports) {
    if (report.state !== 'open') continue
    const group = groups.get(report.sourceKey) ?? {
      sourceKey: report.sourceKey,
      count: 0,
      kinds: [],
      latestAt: report.createdAt,
      openIds: [],
    }
    group.count += 1
    if (!group.kinds.includes(report.kind)) group.kinds.push(report.kind)
    if (report.createdAt > group.latestAt) group.latestAt = report.createdAt
    group.openIds.push(report.id)
    groups.set(report.sourceKey, group)
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || a.sourceKey.localeCompare(b.sourceKey),
  )
}

/** A subscriber sees their own reports and nothing about anyone else (RCE-001.3). */
export function myReports(reports: CardReport[], reporter: string): CardReport[] {
  return reports.filter((report) => report.reporter === reporter)
}

/**
 * A card update closes the reports it answered (RCE-001.4): a fixed card still wearing an open flag
 * is a status lie, so the close happens on the update, not on a publisher's memory.
 */
export function closeOnUpdate(
  reports: CardReport[],
  sourceKeys: string[],
  now: string,
): CardReport[] {
  const updated = new Set(sourceKeys)
  return reports.map((report) =>
    report.state === 'open' && updated.has(report.sourceKey)
      ? { ...report, state: 'closedByUpdate', resolvedAt: now }
      : report,
  )
}

/** Dismissal is silent: the report changes state and nothing is sent to the reporter (RCE-001.5). */
export function dismiss(report: CardReport, now: string): CardReport {
  return { ...report, state: 'dismissed', resolvedAt: now }
}
