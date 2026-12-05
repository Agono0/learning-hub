/**
 * Reports of group content (spec SOC-501 to SOC-503). Rules live in `@learning-hub/core/groups`;
 * this file reads and writes `guild_reports`. One report per person per item, the queue puts a
 * minor safety report first, and an actioned report needs a short reason. The reported person is
 * never told who reported them.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import {
  can,
  fileReport,
  moderationQueue,
  resolveReport,
  type GroupRole,
  type Report,
  type ReportError,
  type ReportReason,
  type ReportResolution,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, guildReports, guilds } from '../schema'

export type GuildReportError =
  | ReportError
  | { code: 'no_guild' }
  | { code: 'forbidden' }
  | { code: 'not_found' }
  | { code: 'reason_required' }
  | { code: 'already_resolved' }

function toCore(row: typeof guildReports.$inferSelect): Report {
  return {
    id: row.id,
    reporterId: row.reporter,
    itemKey: row.itemKey,
    reason: row.reason as ReportReason,
    snapshot: row.snapshot,
    createdAt: row.createdAt,
    resolution: (row.resolution as ReportResolution | null) ?? null,
    resolutionNote: row.resolutionNote,
  }
}

function roleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

/** Files a report and keeps the item as it reads now, so a later edit never rewrites it. */
export function fileGuildReport(
  input: {
    id: string
    guildId: number
    reporter: string
    itemKey: string
    reason: string
    currentText: string
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: Report } | { ok: false; error: GuildReportError } {
  const db = database ?? getDb()
  if (!db.select({ id: guilds.id }).from(guilds).where(eq(guilds.id, input.guildId)).get()) {
    return { ok: false, error: { code: 'no_guild' } }
  }
  const existing = db
    .select()
    .from(guildReports)
    .where(eq(guildReports.itemKey, input.itemKey))
    .all()
    .map(toCore)
  const made = fileReport(
    {
      id: input.id,
      reporterId: input.reporter,
      itemKey: input.itemKey,
      reason: input.reason,
      currentText: input.currentText,
    },
    existing,
    now,
  )
  if (!made.ok) return { ok: false, error: made.error }
  db.insert(guildReports)
    .values({
      id: made.report.id,
      guildId: input.guildId,
      reporter: input.reporter,
      itemKey: input.itemKey,
      reason: made.report.reason,
      snapshot: made.report.snapshot,
      createdAt: now,
    })
    .run()
  return { ok: true, report: made.report }
}

/** The queue a leader or an officer works, severe reasons first and oldest first inside a reason. */
export function moderationQueueFor(
  guildId: number,
  viewer: string,
  database?: LearningHubDB,
): Report[] | null {
  const db = database ?? getDb()
  if (!db.select({ id: guilds.id }).from(guilds).where(eq(guilds.id, guildId)).get()) return null
  if (!can(roleOf(guildId, viewer, db), 'remove_message')) return null
  const open = db
    .select()
    .from(guildReports)
    .where(and(eq(guildReports.guildId, guildId), isNull(guildReports.resolution)))
    .orderBy(asc(guildReports.createdAt))
    .all()
    .map(toCore)
  return moderationQueue(open)
}

/** Resolves a report. Actioned needs a short reason, and content that is gone resolves as unactionable. */
export function resolveGuildReport(
  id: string,
  actor: string,
  resolution: 'actioned' | 'no_action' | 'duplicate',
  note: string,
  contentExists: boolean,
  now: number,
  database?: LearningHubDB,
): { ok: true; report: Report } | { ok: false; error: GuildReportError } {
  const db = database ?? getDb()
  const row = db.select().from(guildReports).where(eq(guildReports.id, id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (!can(roleOf(row.guildId, actor, db), 'remove_message')) {
    return { ok: false, error: { code: 'forbidden' } }
  }
  const decided = resolveReport(toCore(row), resolution, note, contentExists)
  if (!decided.ok) return { ok: false, error: decided.error }
  db.update(guildReports)
    .set({
      reviewer: actor,
      resolution: decided.report.resolution,
      resolutionNote: decided.report.resolutionNote,
      decidedAt: now,
    })
    .where(eq(guildReports.id, id))
    .run()
  return { ok: true, report: decided.report }
}

/** The receipt a reporter keeps: their own report and its state, with no other reporter named. */
export function myReportFor(
  reporter: string,
  itemKey: string,
  database?: LearningHubDB,
): { id: string; resolution: string | null } | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(guildReports)
    .where(and(eq(guildReports.reporter, reporter), eq(guildReports.itemKey, itemKey)))
    .get()
  return row ? { id: row.id, resolution: row.resolution } : null
}

/** The reporter's latest report in a group, so their own view shows one plain receipt line. */
export function latestReportFor(
  guildId: number,
  reporter: string,
  database?: LearningHubDB,
): { id: string; resolution: string | null } | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(guildReports)
    .where(and(eq(guildReports.guildId, guildId), eq(guildReports.reporter, reporter)))
    .orderBy(desc(guildReports.createdAt))
    .get()
  return row ? { id: row.id, resolution: row.resolution } : null
}
