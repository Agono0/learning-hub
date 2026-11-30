/**
 * The audit log as a CSV over a stated date range (AEX-001, AEX-002).
 *
 * Three promises, each with a test:
 * 1. The range is inclusive, ends no more than a year after it starts, and is judged in a
 *    stated timezone offset (AEX-001 rule 1).
 * 2. The file is complete for its range or the export fails loudly. We ask the store for one
 *    row more than the cap allows; if it hands that row back the export is refused rather
 *    than cut off in the middle (AEX-001 rule 2).
 * 3. Rows say what happened to what and never carry the data involved: the old and new value
 *    columns of the log are not read here at all (AEX-002 rule 3).
 */
import { toCsv, withBom } from '../export/csv'
import { AdminExportError, AUDIT_COLUMNS, AUDIT_MAX_SPAN_DAYS } from './rules'

/** One stored event, as far as an export is allowed to look at it. */
export interface AuditRow {
  at: string
  actor: string
  action: string
  target: string
}

/** The most rows one export carries. Past this the owner is asked for a shorter range. */
export const AUDIT_MAX_ROWS = 50_000

export interface AuditRange {
  /** Inclusive start day, `YYYY-MM-DD`. */
  from: string
  /** Inclusive end day, `YYYY-MM-DD`. */
  to: string
  /** Offset from UTC in minutes for the days above (Cairo winter: 120). Default 0. */
  utcOffsetMinutes?: number
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000

/**
 * Turn the stated days into the UTC instants the store is asked for: start of `from`, up to
 * but not including the start of the day after `to`, both shifted by the stated offset.
 */
export function resolveAuditRange(range: AuditRange): {
  startIso: string
  endIso: string
  days: number
} {
  if (!DAY_RE.test(range.from) || !DAY_RE.test(range.to)) {
    throw new AdminExportError('range_invalid', 'Dates must look like 2026-01-31.')
  }
  const offset = range.utcOffsetMinutes ?? 0
  if (!Number.isInteger(offset) || Math.abs(offset) > 14 * 60) {
    throw new AdminExportError('range_invalid', 'The timezone offset is out of range.')
  }
  const start = Date.parse(`${range.from}T00:00:00Z`) - offset * 60_000
  const lastDayStart = Date.parse(`${range.to}T00:00:00Z`)
  if (Number.isNaN(start) || Number.isNaN(lastDayStart)) {
    throw new AdminExportError('range_invalid', 'Dates must be real calendar days.')
  }
  const end = lastDayStart + DAY_MS - offset * 60_000
  if (end <= start)
    throw new AdminExportError('range_invalid', 'The end day is before the start day.')
  const days = Math.round((end - start) / DAY_MS)
  if (days > AUDIT_MAX_SPAN_DAYS) {
    throw new AdminExportError(
      'range_too_long',
      `A range can span at most ${AUDIT_MAX_SPAN_DAYS} days; this one spans ${days}.`,
    )
  }
  return { startIso: new Date(start).toISOString(), endIso: new Date(end).toISOString(), days }
}

/** `member.role.changed` is about a `member`: the first dotted part names the target kind. */
function targetKind(action: string): string {
  return action.split('.')[0] ?? action
}

export interface AuditCsvInput {
  workspaceId: string
  range: AuditRange
  /** ISO time the export ran, written into the file (AEX-001 rule 3). */
  runAt: string
  rows: readonly AuditRow[]
}

/**
 * Build the file. `rows` must hold every event in the range; if it holds more than
 * AUDIT_MAX_ROWS the caller fetched the extra row the completeness check asks for and the
 * export fails here, loudly, instead of shipping a middle-less file.
 */
export function auditCsv(input: AuditCsvInput): { csv: string; rowCount: number } {
  if (input.rows.length > AUDIT_MAX_ROWS) {
    throw new AdminExportError(
      'range_incomplete',
      `This range holds more than ${AUDIT_MAX_ROWS} events. Choose a shorter range.`,
    )
  }
  const { startIso, endIso } = resolveAuditRange(input.range)
  const rows = [...input.rows]
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
    .map((r) => [r.at, r.actor, r.action, targetKind(r.action), r.target, 'ok'])
  const head = [
    `# workspace: ${input.workspaceId}`,
    `# range_from_utc: ${startIso}`,
    `# range_to_utc_exclusive: ${endIso}`,
    `# times_are: UTC (ISO 8601)`,
    `# exported_at: ${input.runAt}`,
    `# rows: ${rows.length}`,
  ]
  return {
    csv: withBom(`${head.join('\r\n')}\r\n${toCsv(AUDIT_COLUMNS, rows)}`),
    rowCount: rows.length,
  }
}
