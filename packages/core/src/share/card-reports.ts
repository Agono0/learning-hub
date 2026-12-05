/**
 * Reports on a shared card (spec 10.108 RCE-001, RCE-002).
 *
 * The share channel is one-to-one and this is the subscriber's only way back upstream. Two rules
 * shape everything here: a report carries the card's `sourceKey` and a reason and nothing else, so
 * the subscriber's own notes, edits and scheduling state never leave their copy; and the publisher
 * sees a queue grouped by card, because forty people flagging one wrong answer is one problem.
 *
 * A report closes itself when the card updates, because a fixed card still wearing an open flag is a
 * status lie. A dismissal is silent: the subscriber is never told, since a per-report reply channel
 * would be a messaging product and this is errata, not a classroom.
 */

/** Why a subscriber flagged a card. `other` requires a line of text, the rest do not. */
export const REPORT_KINDS = ['typo', 'wrongAnswer', 'unclear', 'other'] as const
export type ReportKind = (typeof REPORT_KINDS)[number]

export type ReportState = 'open' | 'closedByUpdate' | 'dismissed'

/** The longest note a subscriber may attach, in characters. */
export const MAX_REPORT_NOTE_LENGTH = 280

export interface CardReport {
  id: string
  channelId: string
  /** The upstream card this report is about. Never a local card id. */
  sourceKey: string
  /** The reporter, kept so the platform can rate-limit; the publisher's view hashes it. */
  reporterUserId: string
  kind: ReportKind
  note: string | null
  state: ReportState
  createdAt: string
  resolvedAt: string | null
}

export interface ReportDraft {
  channelId: string
  sourceKey: string
  reporterUserId: string
  kind: string
  note?: string | null
  /** Injected so the caller owns the clock and tests are not time-dependent. */
  now: string
  id: string
}

export type ReportResult = { ok: true; report: CardReport } | { ok: false; error: string }

const cleanText = (value: string | null | undefined): string =>
  typeof value === 'string' ? value.trim() : ''

/**
 * A filed report, or the reason it cannot be filed. The reason kinds are a closed set, `other`
 * needs its line of text, and no field carries anything from the subscriber's own copy.
 */
export function fileReport(draft: ReportDraft): ReportResult {
  const kind = cleanText(draft.kind)
  if (!REPORT_KINDS.includes(kind as ReportKind)) return { ok: false, error: 'unknown report kind' }
  if (!cleanText(draft.channelId)) return { ok: false, error: 'a report needs a channel' }
  if (!cleanText(draft.sourceKey)) return { ok: false, error: 'a report needs a card' }
  if (!cleanText(draft.reporterUserId)) return { ok: false, error: 'a report needs a reporter' }
  const note = cleanText(draft.note)
  if (kind === 'other' && note === '') return { ok: false, error: 'other needs a line of text' }
  if (note.length > MAX_REPORT_NOTE_LENGTH) return { ok: false, error: 'the note is too long' }
  return {
    ok: true,
    report: {
      id: draft.id,
      channelId: draft.channelId,
      sourceKey: draft.sourceKey,
      reporterUserId: draft.reporterUserId,
      kind: kind as ReportKind,
      note: note === '' ? null : note,
      state: 'open',
      createdAt: draft.now,
      resolvedAt: null,
    },
  }
}

export interface ReportGroup {
  sourceKey: string
  count: number
  /** Oldest open report first, so the queue is ordered by how long a card has been wrong. */
  firstReportedAt: string
  kinds: ReportKind[]
  /** The publisher's view never sees who reported, only that someone did. */
  reports: Array<Omit<CardReport, 'reporterUserId'>>
}

/** The publisher's queue: one row per card, counts, no reporter identity. */
export function publisherQueue(reports: readonly CardReport[]): ReportGroup[] {
  const byCard = new Map<string, CardReport[]>()
  for (const report of reports) {
    if (report.state !== 'open') continue
    const list = byCard.get(report.sourceKey) ?? []
    list.push(report)
    byCard.set(report.sourceKey, list)
  }
  return [...byCard.entries()]
    .map(([sourceKey, list]) => {
      const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      return {
        sourceKey,
        count: sorted.length,
        firstReportedAt: sorted[0]?.createdAt ?? '',
        kinds: [...new Set(sorted.map((r) => r.kind))],
        reports: sorted.map(({ reporterUserId: _ignored, ...rest }) => rest),
      }
    })
    .sort((a, b) => b.count - a.count || a.firstReportedAt.localeCompare(b.firstReportedAt))
}

/** What one subscriber may see: their own reports on this channel, and nobody else's. */
export function subscriberView(
  reports: readonly CardReport[],
  channelId: string,
  reporterUserId: string,
): CardReport[] {
  return reports
    .filter((r) => r.channelId === channelId && r.reporterUserId === reporterUserId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * Close the open reports on cards that just updated. Called with the source keys a channel update
 * carried, so a fix closes its own reports and nothing else moves.
 */
export function closeOnUpdate(
  reports: readonly CardReport[],
  updatedSourceKeys: readonly string[],
  now: string,
): CardReport[] {
  const updated = new Set(updatedSourceKeys)
  return reports.map((report) =>
    report.state === 'open' && updated.has(report.sourceKey)
      ? { ...report, state: 'closedByUpdate' as const, resolvedAt: now }
      : report,
  )
}

/** Dismissal is the publisher's act and produces no notice to the reporter, by design. */
export function dismissReport(report: CardReport, now: string): CardReport {
  if (report.state !== 'open') return report
  return { ...report, state: 'dismissed', resolvedAt: now }
}
