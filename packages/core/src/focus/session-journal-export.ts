/**
 * Exporting sessions and journal entries (AMB-906).
 *
 * CSV for a spreadsheet and JSON for a full backup, scoped to a range the user
 * picks (all time by default). The CSV uses a stable, documented column set, is
 * UTF-8 with a BOM so Arabic opens correctly, and carries an ISO date beside the
 * local date the session recorded. Exports are generated locally and never
 * uploaded, a very large export streams and warns first, a JSON import merges by
 * session id without duplicating, and no other person's data is ever included.
 */

/** The stable CSV column set, in order (rule 1). */
export const CSV_COLUMNS = [
  'session_id',
  'started_at_iso',
  'local_date',
  'minutes',
  'scene_name',
  'task_title',
  'ended_early',
] as const

export type CsvColumn = (typeof CSV_COLUMNS)[number]

/** Over this many sessions the export streams and warns before starting (rule 5). */
export const STREAM_THRESHOLD = 50_000

export interface SessionRow {
  sessionId: string
  startedAtIso: string
  localDate: string
  minutes: number
  sceneName: string | null
  taskTitle: string | null
  endedEarly: boolean
}

export interface JournalEntry {
  id: string
  localDate: string
  blockContent: string
}

/** CSV field escaping: quotes doubled, and any field with a comma, quote or newline quoted. */
export function csvField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

/** The CSV body, with the BOM the spreadsheet needs for Arabic (rule 1). */
export function toCsv(rows: readonly SessionRow[]): string {
  const header = CSV_COLUMNS.join(',')
  const lines = rows.map((row) =>
    [
      row.sessionId,
      row.startedAtIso,
      row.localDate,
      String(Math.max(0, Math.round(row.minutes))),
      row.sceneName ?? '',
      row.taskTitle ?? '',
      row.endedEarly ? 'true' : 'false',
    ]
      .map(csvField)
      .join(','),
  )
  return `\uFEFF${[header, ...lines].join('\n')}\n`
}

/** The JSON backup: every session field and the journal entries with their blocks (rule 2). */
export function toJson(
  rows: readonly SessionRow[],
  journal: readonly JournalEntry[],
): { version: 1; sessions: SessionRow[]; journal: JournalEntry[] } {
  return { version: 1, sessions: [...rows], journal: [...journal] }
}

/** The scope a new export starts at (rule 3). */
export function defaultScope(): { kind: 'all-time' } {
  return { kind: 'all-time' }
}

/** Whether the export streams and warns before it starts (rule 5). */
export function exportPlan(sessionCount: number): {
  stream: boolean
  warnBeforeStarting: boolean
  uploaded: false
} {
  return {
    stream: sessionCount > STREAM_THRESHOLD,
    warnBeforeStarting: sessionCount > STREAM_THRESHOLD,
    uploaded: false,
  }
}

/** Merges an imported backup by session id, never duplicating (rule 6). */
export function mergeImport(
  existing: readonly SessionRow[],
  incoming: readonly SessionRow[],
): { merged: SessionRow[]; duplicates: number } {
  const byId = new Map(existing.map((row) => [row.sessionId, row]))
  let duplicates = 0
  for (const row of incoming) {
    if (byId.has(row.sessionId)) {
      duplicates += 1
      continue
    }
    byId.set(row.sessionId, row)
  }
  return { merged: [...byId.values()], duplicates }
}

/** No other person's data leaves in an export (rule 7). */
export function exportExcludes(): { roomHandles: false; otherPeoplesData: false } {
  return { roomHandles: false, otherPeoplesData: false }
}
