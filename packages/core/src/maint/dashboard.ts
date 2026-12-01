/**
 * The one screen that says how accessibility is doing (MNT-008).
 *
 * Not a score. A number out of a hundred invites gaming and tells nobody what to fix. The dashboard is
 * rows, each with what it covers, when it was last checked, who owns it and how many defects are open.
 *
 * What it does not do: it does not compute a grade, on purpose.
 */

/** One row of the dashboard (rule 1). */
export interface DashboardRow {
  id: string
  key: string
  lastCheckedAt: number | null
  owner: string | null
  openDefects: number
}

/** How old a check may be before the row is out of date. */
export const CHECK_MAX_AGE_DAYS = 90

/** True when the row needs a check (rule 2). */
export function rowIsStale(row: DashboardRow, now: number): boolean {
  if (row.lastCheckedAt === null) return true
  const age = now - row.lastCheckedAt
  return age > CHECK_MAX_AGE_DAYS * 24 * 60 * 60 * 1000
}

/** Rows that cannot be trusted to describe today (rules 2 and 3). */
export function rowsNeedingAttention(rows: readonly DashboardRow[], now: number): DashboardRow[] {
  return rows.filter((row) => rowIsStale(row, now) || (row.owner ?? '').trim() === '')
}

/** Totals per row, never a single score (rule 5). */
export function dashboardTotals(rows: readonly DashboardRow[]): {
  rows: number
  openDefects: number
  stale: number
  unowned: number
} {
  return {
    rows: rows.length,
    openDefects: rows.reduce((sum, row) => sum + Math.max(0, row.openDefects), 0),
    stale: rows.filter((row) => row.lastCheckedAt === null).length,
    unowned: rows.filter((row) => (row.owner ?? '').trim() === '').length,
  }
}

/**
 * Reject a score.
 *
 * The rule is "no scores", so this exists to be called by a test: a dashboard model that carries a
 * `score` field is a dashboard that will be gamed.
 */
export function carriesScore(model: Record<string, unknown>): boolean {
  return Object.keys(model).some((key) => /score|grade|rating|percent/i.test(key))
}
