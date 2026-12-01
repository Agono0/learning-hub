/**
 * Per-form submissions report (DBS-303 rule 2).
 *
 * Counts and times only. The entry pins that a spam-filtered submission contributes a count and
 * never its content, and this module goes further: there is no stored counter for filtered
 * submissions yet, so the report answers `null` for that number rather than `0`. A zero would be a
 * claim that nothing was filtered, which the data cannot support.
 */
export interface SubmissionEntry {
  id: string
  /** ISO timestamp of the submission. */
  at: string
  /** Whether the row carries the DBS-298 via-form marker. */
  viaForm: boolean
}

export interface SubmissionReport {
  total: number
  /** Submissions per UTC day, oldest day first. */
  byDay: { day: string; count: number }[]
  firstAt: string | null
  lastAt: string | null
  /** Always null today: nothing counts a filtered submission yet. */
  spamFiltered: null
}

export function submissionReport(entries: readonly SubmissionEntry[]): SubmissionReport {
  const days = new Map<string, number>()
  let firstAt: string | null = null
  let lastAt: string | null = null
  for (const entry of entries) {
    const day = entry.at.slice(0, 10)
    days.set(day, (days.get(day) ?? 0) + 1)
    if (firstAt === null || entry.at < firstAt) firstAt = entry.at
    if (lastAt === null || entry.at > lastAt) lastAt = entry.at
  }
  return {
    total: entries.length,
    byDay: [...days.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([day, count]) => ({ day, count })),
    firstAt,
    lastAt,
    spamFiltered: null,
  }
}
