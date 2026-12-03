/**
 * The resume offer for sittings left open (spec 24/24 ARE-237). Pure: "now" is
 * passed in. The clock is the server's `endsAt`, so what a learner sees is the
 * time the sitting really has left, not a timer that kept or lost seconds on
 * a closed screen.
 */
export interface OpenSittingRow {
  id: number
  profileId: number
  startedAt: string
  /** Server end instant, ISO. */
  endsAt: string
}

export interface ResumeOffer {
  attemptId: number
  profileId: number
  startedAt: string
  /** Milliseconds left on the server clock; 0 once the end has passed. */
  remainingMs: number
  /** True once the end passed: opening it submits what was saved, it cannot be continued. */
  overdue: boolean
}

/** One offer per open sitting, ones with time left first, then newest start first. */
export function buildResumeOffers(rows: readonly OpenSittingRow[], nowMs: number): ResumeOffer[] {
  const offers: ResumeOffer[] = []
  for (const row of rows) {
    const end = Date.parse(row.endsAt)
    if (Number.isNaN(end)) continue
    const remainingMs = Math.max(0, end - nowMs)
    offers.push({
      attemptId: row.id,
      profileId: row.profileId,
      startedAt: row.startedAt,
      remainingMs,
      overdue: remainingMs === 0,
    })
  }
  return offers.sort(
    (a, b) =>
      Number(a.overdue) - Number(b.overdue) ||
      b.startedAt.localeCompare(a.startedAt) ||
      b.attemptId - a.attemptId,
  )
}
