/**
 * Safeguarding storage (spec SOC-1501 to 1506). Rules live in `@learning-hub/core/safeguarding`;
 * this file reads and writes `tutor_checks`, `safeguarding_reports` and `guardian_links`. A report
 * is never assigned to an account it names, and the other side only ever learns that one was
 * filed. No chat text or note is stored here.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  assignReviewer,
  publicReportMark,
  reportRetentionUntil,
  TUTOR_CHECKS,
  type SafeguardingReport,
  type TutorCheck,
  type TutorStanding,
} from '@learning-hub/core/safeguarding'
import { getDb, type LearningHubDB } from '../client'
import { guardianLinks, safeguardingReports, tutorChecks } from '../schema'

function isCheck(value: string): value is TutorCheck {
  return (TUTOR_CHECKS as readonly string[]).includes(value)
}

/** Records a completed check. A second completion of the same check replaces the first. */
export function saveTutorCheck(
  alias: string,
  check: string,
  completedAt: number,
  expiresAt: number | null,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'bad_check' } } {
  if (!isCheck(check)) return { ok: false, error: { code: 'bad_check' } }
  const db = database ?? getDb()
  db.insert(tutorChecks)
    .values({ alias, checkName: check, completedAt, expiresAt })
    .onConflictDoUpdate({
      target: [tutorChecks.alias, tutorChecks.checkName],
      set: { completedAt, expiresAt },
    })
    .run()
  return { ok: true }
}

/** What a tutor's standing is right now, as the matching rules read it. */
export function tutorStandingOf(
  alias: string,
  openModerationAction: boolean,
  database?: LearningHubDB,
): TutorStanding {
  const db = database ?? getDb()
  const rows = db.select().from(tutorChecks).where(eq(tutorChecks.alias, alias)).all()
  const checks: TutorStanding['checks'] = {}
  for (const row of rows) {
    if (!isCheck(row.checkName)) continue
    checks[row.checkName] = { completedAt: row.completedAt, expiresAt: row.expiresAt }
  }
  return { checks, openModerationAction }
}

function toCore(row: typeof safeguardingReports.$inferSelect): SafeguardingReport {
  return {
    sessionId: row.sessionId,
    reporter: row.reporter,
    accounts: row.accounts,
    includeText: row.includeText,
    filedAt: row.filedAt,
  }
}

/**
 * Files a report. The reviewer is the first one who is not the reporter and not an account the
 * report names, so nobody reviews their own case.
 */
export function fileSafeguardingReport(
  input: {
    id: string
    sessionId: string
    reporter: string
    accounts: string[]
    includeText: boolean
  },
  reviewers: string[],
  named: string[],
  now: number,
  database?: LearningHubDB,
): { ok: true; report: SafeguardingReport; reviewer: string | null } {
  const db = database ?? getDb()
  const report: SafeguardingReport = {
    sessionId: input.sessionId,
    reporter: input.reporter,
    accounts: [...new Set([input.reporter, ...input.accounts])],
    includeText: input.includeText,
    filedAt: now,
  }
  const reviewer = assignReviewer(report, reviewers, named)
  db.insert(safeguardingReports)
    .values({
      id: input.id,
      sessionId: report.sessionId,
      reporter: report.reporter,
      accounts: report.accounts,
      includeText: report.includeText,
      filedAt: report.filedAt,
      reviewer,
      retentionUntil: reportRetentionUntil(now),
    })
    .run()
  return { ok: true, report, reviewer }
}

/** Open reports, oldest first. A resolved one leaves the queue. */
export function openSafeguardingReports(
  database?: LearningHubDB,
): { id: string; report: SafeguardingReport; reviewer: string | null }[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(safeguardingReports)
    .where(isNull(safeguardingReports.resolvedAt))
    .orderBy(asc(safeguardingReports.filedAt))
    .all()
    .map((row) => ({ id: row.id, report: toCore(row), reviewer: row.reviewer }))
}

export function resolveSafeguardingReport(
  id: string,
  resolution: string,
  now: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const res = db
    .update(safeguardingReports)
    .set({ resolution, resolvedAt: now })
    .where(and(eq(safeguardingReports.id, id), isNull(safeguardingReports.resolvedAt)))
    .run()
  return (res?.changes ?? 0) > 0
}

/** What the session record and the other side may show: only that a report exists. */
export function reportMarkForSession(
  sessionId: string,
  database?: LearningHubDB,
): { reportFiled: boolean } {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(safeguardingReports)
    .where(eq(safeguardingReports.sessionId, sessionId))
    .all()
    .map(toCore)
  return publicReportMark(rows)
}

/** The links a learner made, newest first. A revoked one is not listed. */
export function listGuardianLinksFor(
  learner: string,
  database?: LearningHubDB,
): { id: string; createdAt: number }[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(guardianLinks)
    .where(and(eq(guardianLinks.learner, learner), isNull(guardianLinks.revokedAt)))
    .all()
    .map((row) => ({ id: row.id, createdAt: row.createdAt }))
}

/** What the person who filed a report can see of it: the session and the state, nothing more. */
export function listReportsBy(
  reporter: string,
  database?: LearningHubDB,
): { sessionId: string; filedAt: number; resolution: string | null }[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(safeguardingReports)
    .where(eq(safeguardingReports.reporter, reporter))
    .all()
    .map((row) => ({ sessionId: row.sessionId, filedAt: row.filedAt, resolution: row.resolution }))
}

export function createGuardianLink(
  id: string,
  learner: string,
  now: number,
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.insert(guardianLinks).values({ id, learner, createdAt: now }).run()
}

/** A guardian link is revoked by the learner it belongs to, and reads as gone afterwards. */
export function revokeGuardianLink(
  id: string,
  learner: string,
  now: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const res = db
    .update(guardianLinks)
    .set({ revokedAt: now })
    .where(
      and(
        eq(guardianLinks.id, id),
        eq(guardianLinks.learner, learner),
        isNull(guardianLinks.revokedAt),
      ),
    )
    .run()
  return (res?.changes ?? 0) > 0
}

/** An unknown or revoked link returns null, so a guardian page cannot tell them apart. */
export function guardianLinkOf(
  id: string,
  database?: LearningHubDB,
): { learner: string; createdAt: number } | null {
  const db = database ?? getDb()
  const row = db.select().from(guardianLinks).where(eq(guardianLinks.id, id)).get()
  if (!row || row.revokedAt !== null) return null
  return { learner: row.learner, createdAt: row.createdAt }
}
