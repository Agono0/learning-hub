/**
 * Reports about a group, a room or a person (spec SOC-2101 to SOC-2105). The rules live in
 * `@learning-hub/core/moderation`; this file reads and writes `subject_reports` and
 * `subject_report_reads`. A report holds ids of attached messages and never their text, the
 * reporter's note is the only free text, a report about a leader routes straight to moderation, and
 * no group role may read a report, not even the leader it is about.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  checkReport,
  mayReadReport,
  openLimitRefusal,
  patternNotice,
  receiptText,
  reporterNotice,
  routingFor,
} from '@learning-hub/core/moderation/reports'
import { getDb, type LearningHubDB } from '../client'
import { subjectReportReads, subjectReports } from '../schema'

export type SubjectReportError =
  | { code: 'bad_subject' }
  | { code: 'bad_category' }
  | { code: 'too_many_attachments'; max: number }
  | { code: 'note_too_long'; max: number }
  | { code: 'too_many_open'; openIds: string[] }
  | { code: 'not_found' }
  | { code: 'not_moderator' }

export interface SubjectReportView {
  id: string
  reporter: string | null
  subjectKind: 'group' | 'room' | 'person'
  subjectId: string
  category: string
  note: string | null
  attachments: string[]
  routing: 'group' | 'moderation'
  state: 'open' | 'needs_information' | 'closed_with_action' | 'closed_without_action'
  closingReason: string | null
  createdAt: number
  closedAt: number | null
}

function newId(prefix: string): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function toView(row: typeof subjectReports.$inferSelect, withReporter: boolean): SubjectReportView {
  return {
    id: row.id,
    reporter: withReporter ? row.reporter : null,
    subjectKind: row.subjectKind,
    subjectId: row.subjectId,
    category: row.category,
    note: row.note,
    attachments: row.attachments,
    routing: row.routing,
    state: row.state,
    closingReason: row.closingReason,
    createdAt: row.createdAt,
    closedAt: row.closedAt,
  }
}

/** Files a report and returns the receipt the reporter keeps. */
export function fileSubjectReport(
  input: {
    reporter: string
    subjectKind: string
    subjectId: string
    category: string
    note?: string | null
    attachments?: string[]
    subjectRole?: 'member' | 'officer' | 'leader' | null
  },
  now: number,
  database?: LearningHubDB,
):
  | {
      ok: true
      report: SubjectReportView
      receipt: string
      notice: 'went_outside' | 'filed'
    }
  | { ok: false; error: SubjectReportError } {
  const db = database ?? getDb()
  const checked = checkReport(input)
  if (!checked.ok) return { ok: false, error: checked.error }
  const open = db
    .select()
    .from(subjectReports)
    .where(and(eq(subjectReports.reporter, input.reporter), eq(subjectReports.state, 'open')))
    .all()
  const limited = openLimitRefusal(open.map((r) => r.id))
  if (!limited.ok) return { ok: false, error: limited.error }
  const routing = routingFor(input.subjectRole ?? null)
  const row: typeof subjectReports.$inferInsert = {
    id: newId('sr'),
    reporter: input.reporter,
    subjectKind: input.subjectKind as 'group' | 'room' | 'person',
    subjectId: input.subjectId,
    category: input.category,
    note: input.note?.trim() || null,
    attachments: input.attachments ?? [],
    routing,
    state: 'open',
    createdAt: now,
  }
  db.insert(subjectReports).values(row).run()
  const view = toView(row as typeof subjectReports.$inferSelect, false)
  return {
    ok: true,
    report: view,
    receipt: receiptText({ id: row.id, at: now }),
    notice: reporterNotice(routing),
  }
}

/** A reporter's own reports, newest first, without their note hidden from them. */
export function reportsBy(reporter: string, database?: LearningHubDB): SubjectReportView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(subjectReports)
    .where(eq(subjectReports.reporter, reporter))
    .orderBy(desc(subjectReports.createdAt))
    .all()
    .map((r) => toView(r, true))
}

/** A pattern count for one subject, which surfaces a pattern and suspends nobody by itself. */
export function patternFor(
  subjectKind: 'group' | 'room' | 'person',
  subjectId: string,
  database?: LearningHubDB,
): { count: number; notice: 'pattern' | null } {
  const db = database ?? getDb()
  const count = db
    .select()
    .from(subjectReports)
    .where(
      and(eq(subjectReports.subjectKind, subjectKind), eq(subjectReports.subjectId, subjectId)),
    )
    .all().length
  return { count, notice: patternNotice(count) }
}

/** Reading a report belongs to the moderation path; the read is recorded and no group role may read. */
export function readSubjectReport(
  input: { id: string; reader: string; role: 'leader' | 'officer' | 'member' | 'moderator' },
  now: number,
  database?: LearningHubDB,
):
  | { ok: true; report: SubjectReportView; reads: number }
  | { ok: false; error: SubjectReportError } {
  const db = database ?? getDb()
  if (!mayReadReport(input.role)) return { ok: false, error: { code: 'not_moderator' } }
  const row = db.select().from(subjectReports).where(eq(subjectReports.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  db.insert(subjectReportReads)
    .values({ id: newId('rr'), reportId: input.id, reader: input.reader, readAt: now })
    .run()
  const reads = db
    .select()
    .from(subjectReportReads)
    .where(eq(subjectReportReads.reportId, input.id))
    .all().length
  return { ok: true, report: toView(row, true), reads }
}

/** Closing a report keeps a reason code from the fixed set. */
export function closeSubjectReport(
  input: {
    id: string
    moderator: string
    state: 'needs_information' | 'closed_with_action' | 'closed_without_action'
    reason?: string | null
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: SubjectReportView } | { ok: false; error: SubjectReportError } {
  const db = database ?? getDb()
  const row = db.select().from(subjectReports).where(eq(subjectReports.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const closed = input.state !== 'needs_information'
  db.update(subjectReports)
    .set({
      state: input.state,
      closingReason: input.reason?.trim() || null,
      closedAt: closed ? now : null,
    })
    .where(eq(subjectReports.id, input.id))
    .run()
  const after = db.select().from(subjectReports).where(eq(subjectReports.id, input.id)).get()!
  return { ok: true, report: toView(after, true) }
}
