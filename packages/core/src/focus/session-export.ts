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
}
