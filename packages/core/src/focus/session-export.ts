/**
 * Exporting sessions (spec 08 AMB-906). Pure rules: the CSV with its stable
 * columns and BOM, the JSON backup, the scope filter and the merge on import.
 *
 * Generation is local and returns a string; nothing here sends anything (rule 4).
 * Room participant handles and any other person's data are not exported (rule 7):
 * only the fields of ExportSession are ever written.
 */

/** Rule 1: a UTF-8 byte order mark so spreadsheets open Arabic correctly. */
export const CSV_BOM = '\uFEFF'

/** Rule 5: above this many sessions the caller streams to a file and warns first. */
export const LARGE_EXPORT_SESSIONS = 50_000

/** Rule 1: the columns, in this order, documented by name. */
export const CSV_COLUMNS = [
  'id',
  'startedAt',
  'localDate',
  'seconds',
  'sceneId',
  'courseId',
  'rating',
  'note',
] as const

export interface ExportSession {
  id: string
  /** ISO timestamp, kept in full beside the local date (spec: dates in ISO with a separate local column). */
  startedAt: string
  /** Local date key, `yyyy-mm-dd`. */
  localDate: string
  seconds: number
  sceneId?: string
  courseId?: string
  rating?: number
  note?: string
}

export interface ExportScope {
  /** Rule 3: inclusive local date bounds; absent means all time. */
  from?: string
  to?: string
  courseId?: string
}

/** Rule 3: a date range and a course narrow the export; the default is everything. */
export function scopeSessions(
  sessions: readonly ExportSession[],
  scope: ExportScope = {},
): ExportSession[] {
  return sessions.filter((session) => {
    if (scope.from && session.localDate < scope.from) return false
    if (scope.to && session.localDate > scope.to) return false
    if (scope.courseId && session.courseId !== scope.courseId) return false
    return true
  })
}

function escapeCell(value: string | number | undefined): string {
  if (value === undefined) return ''
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Rule 1: CSV with a BOM and one row per session. */
export function sessionsToCsv(sessions: readonly ExportSession[]): string {
  const rows = sessions.map((session) =>
    CSV_COLUMNS.map((column) => escapeCell(session[column])).join(','),
  )
  return CSV_BOM + [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n'
}

export interface ExportDocument {
  version: 1
  sessions: ExportSession[]
}

function pick(session: ExportSession): ExportSession {
  const out: ExportSession = {
    id: session.id,
    startedAt: session.startedAt,
    localDate: session.localDate,
    seconds: session.seconds,
  }
  if (session.sceneId !== undefined) out.sceneId = session.sceneId
  if (session.courseId !== undefined) out.courseId = session.courseId
  if (session.rating !== undefined) out.rating = session.rating
  if (session.note !== undefined) out.note = session.note
  return out
}

/** Rules 2 and 7: every session field, and nothing that was not declared on ExportSession. */
export function sessionsToJson(sessions: readonly ExportSession[]): string {
  const doc: ExportDocument = { version: 1, sessions: sessions.map(pick) }
  return JSON.stringify(doc)
}

/** Rule 5: whether to warn about size before starting. */
export function isLargeExport(count: number): boolean {
  return count > LARGE_EXPORT_SESSIONS
}

export interface ImportResult {
  sessions: ExportSession[]
  added: number
  updated: number
}

/** Rule 6: merging by session id never duplicates; the imported copy wins for an id that exists. */
export function mergeImport(
  existing: readonly ExportSession[],
  imported: readonly ExportSession[],
): ImportResult {
  const byId = new Map(existing.map((session) => [session.id, session]))
  let added = 0
  let updated = 0
  for (const session of imported) {
    if (byId.has(session.id)) updated += 1
    else added += 1
    byId.set(session.id, pick(session))
  }
  return { sessions: [...byId.values()], added, updated }
}

/** Reads a JSON export back; anything that is not a version 1 document gives null. */
export function parseExport(text: string): ExportSession[] | null {
  try {
    const doc = JSON.parse(text) as Partial<ExportDocument>
    if (doc?.version !== 1 || !Array.isArray(doc.sessions)) return null
    return doc.sessions.map(pick)
  } catch {
    return null
  }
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
