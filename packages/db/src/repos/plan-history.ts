/**
 * The plan history (spec 19.9 PLN-186). Plain reads and one writer over the `plan_history` table (migration
 * 527). The table is read and written with SQL through the driver handle, so this file does not need an entry in
 * `schema.ts`. The rules (what an entry says, the 100 entry cap, the one year age) live in core
 * `appendHistory`; the writer here only stores the entry core produced and deletes what core no longer keeps.
 */
import { getDb, type LearningHubDB } from '../client'

export interface PlanHistoryRow {
  seq: number
  day: string
  kind: string
  summary: string
  /** JSON text of the counts, exactly as core produced them. */
  counts: string
  linkDay: string
}

interface Raw {
  seq: number
  day: string
  kind: string
  summary: string
  counts: string
  link_day: string
}

/** Every stored entry, oldest first. At most the cap, so reading all of them is bounded. */
export function listPlanHistory(options: { database?: LearningHubDB } = {}): PlanHistoryRow[] {
  const db = options.database ?? getDb()
  const rows = db.$client
    .prepare('SELECT seq, day, kind, summary, counts, link_day FROM plan_history ORDER BY seq ASC')
    .all() as Raw[]
  return rows.map((r) => ({
    seq: r.seq,
    day: r.day,
    kind: r.kind,
    summary: r.summary,
    counts: r.counts,
    linkDay: r.link_day,
  }))
}

/**
 * Store one entry and delete every row whose sequence is not in `keepSeqs` (the entries core kept after its cap
 * and age rules), in one transaction. `keepSeqs` must include the new entry.
 */
export function appendPlanHistoryRow(
  row: PlanHistoryRow,
  keepSeqs: readonly number[],
  options: { database?: LearningHubDB; now?: string } = {},
): void {
  const db = options.database ?? getDb()
  const client = db.$client
  const createdAt = options.now ?? new Date().toISOString()
  client
    .transaction(() => {
      client
        .prepare(
          'INSERT INTO plan_history (seq, day, kind, summary, counts, link_day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .run(row.seq, row.day, row.kind, row.summary, row.counts, row.linkDay, createdAt)
      const keep = new Set(keepSeqs)
      for (const r of client.prepare('SELECT seq FROM plan_history').all() as { seq: number }[]) {
        if (!keep.has(r.seq)) client.prepare('DELETE FROM plan_history WHERE seq = ?').run(r.seq)
      }
    })
    .immediate()
}
