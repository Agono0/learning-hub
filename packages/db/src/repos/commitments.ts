/**
 * Commitments repository — precommitment contracts and honest accountability tracking.
 *
 * Implements precommitment devices (Ariely & Wertenbroch 2002; Bryan et al. 2010).
 */
import { and, desc, eq, gte, isNull, lt, or, sql } from 'drizzle-orm'
import { dayKey } from '@learning-hub/core/streaks'
import { pendingKeyChangeTombstone, pendingTombstone } from '../sync'
import { getDb, type LearningHubDB } from '../client'
import { commitments, focusSessions, lessons } from '../schema'

export type CommitmentRow = typeof commitments.$inferSelect

export const COMMITMENT_METRICS = ['reviews', 'focus_minutes', 'lessons'] as const
export type CommitmentMetric = (typeof COMMITMENT_METRICS)[number]

export interface CreateCommitmentInput {
  title: string
  metric: CommitmentMetric
  threshold: number
  stakes?: string | null
  endsAt?: string | null
}

export interface PatchCommitmentInput {
  title?: string
  metric?: CommitmentMetric
  threshold?: number
  stakes?: string | null
  status?: 'active' | 'kept' | 'broken' | 'cancelled'
  endsAt?: string | null
}

export interface CommitmentReportItem {
  commitment: CommitmentRow
  week: { start: string; end: string }
  value: number
  threshold: number
  met: boolean
  note: string | null
}

function mondayOf(date: Date, tzOffsetMinutes = 0): string {
  const key = dayKey(date, tzOffsetMinutes)
  const d = new Date(key + 'T00:00:00Z')
  const shift = (d.getUTCDay() + 6) % 7
  return dayKey(new Date(d.getTime() - shift * 86_400_000))
}

function localWeekRange(
  weekStart: string,
  weekEnd: string,
  tzOffsetMinutes: number,
): { start: string; end: string } {
  const startMs = Date.parse(weekStart + 'T00:00:00Z') + tzOffsetMinutes * 60_000
  const endMs = Date.parse(weekEnd + 'T00:00:00Z') + tzOffsetMinutes * 60_000 + 86_400_000
  return { start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString() }
}

/**
 * Computes weekly metric value directly from active database rows.
 */
export function weeklyMetricValue(
  metric: CommitmentMetric,
  weekStart: string,
  weekEnd: string,
  tz: number,
  db: LearningHubDB,
): number {
  if (metric === 'reviews') {
    const rows = db.all<{ total: number }>(
      sql`SELECT coalesce(sum(reviews), 0) AS total FROM v_daily_reviews WHERE day BETWEEN ${weekStart} AND ${weekEnd}`,
    )
    return rows[0]?.total ?? 0
  }

  const { start, end } = localWeekRange(weekStart, weekEnd, tz)

  if (metric === 'focus_minutes') {
    const [row] = db
      .select({ minutes: sql<number>`coalesce(sum(${focusSessions.actualMinutes}), 0)` })
      .from(focusSessions)
      .where(
        and(
          gte(focusSessions.startedAt, start),
          lt(focusSessions.startedAt, end),
          eq(focusSessions.completed, true),
        ),
      )
      .all()
    return row?.minutes ?? 0
  }

  const [row] = db
    .select({ n: sql<number>`count(*)` })
    .from(lessons)
    .where(and(gte(lessons.completedAt, start), lt(lessons.completedAt, end)))
    .all()
  return row?.n ?? 0
}

/**
 * List commitments with active weekly tracking progress reports.
 */
export function listCommitments(
  opts: {
    tzOffset?: number
    now?: Date
    db?: LearningHubDB
  } = {},
): {
  commitments: CommitmentRow[]
  report: CommitmentReportItem[]
  week: { start: string; end: string }
} {
  const db = opts.db ?? getDb()
  const tz = opts.tzOffset ?? 0
  const nowDate = opts.now ?? new Date()
  const rows = db.select().from(commitments).orderBy(desc(commitments.startedAt)).all()
  const weekStart = mondayOf(nowDate, tz)
  const weekEnd = dayKey(new Date(Date.parse(weekStart + 'T00:00:00Z') + 6 * 86_400_000))

  const report = rows
    .filter((c) => c.status === 'active')
    .map((c) => {
      const isKnownMetric = (COMMITMENT_METRICS as readonly string[]).includes(c.metric)
      const metric = isKnownMetric ? (c.metric as CommitmentMetric) : null
      const value = metric ? weeklyMetricValue(metric, weekStart, weekEnd, tz, db) : 0
      return {
        commitment: c,
        week: { start: weekStart, end: weekEnd },
        value,
        threshold: c.threshold,
        met: value >= c.threshold,
        note: metric ? null : `Unknown metric "${c.metric}" — treat manually`,
      }
    })

  return { commitments: rows, report, week: { start: weekStart, end: weekEnd } }
}

/** The statuses a commitment can be adjudicated into (spec 31/ECO-1006). */
export type CommitmentStatus = 'active' | 'kept' | 'broken' | 'cancelled'

export interface CommitmentAdjudication {
  id: number
  title: string
  previousStatus: CommitmentStatus
  status: CommitmentStatus
  value: number
  threshold: number
  met: boolean
  changed: boolean
}

/**
 * Adjudicate the weekly report into a status (spec 31/ECO-1006). The weekly
 * report used to be read-only, so `status` never left `active` and `endsAt` was
 * never compared with anything. A commitment is kept as soon as the week's
 * measured value reaches the threshold, and broken when its end date has passed
 * without reaching it. Cancelled rows are left alone. Idempotent: running it
 * twice changes nothing the second time.
 */
function commitmentAdjudications(
  opts: { tzOffset?: number; now?: Date; db?: LearningHubDB } = {},
): CommitmentAdjudication[] {
  const db = opts.db ?? getDb()
  const tz = opts.tzOffset ?? 0
  const nowDate = opts.now ?? new Date()
  const weekStart = mondayOf(nowDate, tz)
  const weekEnd = dayKey(new Date(Date.parse(weekStart + 'T00:00:00Z') + 6 * 86_400_000))
  const rows = db.select().from(commitments).all()
  const out: CommitmentAdjudication[] = []

  for (const row of rows) {
    const previousStatus = row.status as CommitmentStatus
    if (previousStatus !== 'active') continue
    const isKnownMetric = (COMMITMENT_METRICS as readonly string[]).includes(row.metric)
    const value = isKnownMetric
      ? weeklyMetricValue(row.metric as CommitmentMetric, weekStart, weekEnd, tz, db)
      : 0
    const met = isKnownMetric && value >= row.threshold
    const ended = row.endsAt ? Date.parse(row.endsAt) <= nowDate.getTime() : false
    const status: CommitmentStatus = met ? 'kept' : ended ? 'broken' : 'active'
    out.push({
      id: row.id,
      title: row.title,
      previousStatus,
      status,
      value,
      threshold: row.threshold,
      met,
      changed: status !== previousStatus,
    })
  }

  return out
}

/**
 * What the adjudication would decide, without writing anything (spec
 * 31/ECO-1006). A read never mints state: GET /api/commitments shows this, and
 * only the explicit POST persists it.
 */
export function previewCommitmentAdjudications(
  opts: { tzOffset?: number; now?: Date; db?: LearningHubDB } = {},
): CommitmentAdjudication[] {
  return commitmentAdjudications(opts)
}

/**
 * Persist the adjudication (spec 31/ECO-1006), called from
 * POST /api/commitments/adjudicate, never from a GET. Idempotent: a second run
 * finds nothing to change.
 */
export function adjudicateCommitments(
  opts: { tzOffset?: number; now?: Date; db?: LearningHubDB } = {},
): CommitmentAdjudication[] {
  const db = opts.db ?? getDb()
  const decisions = commitmentAdjudications(opts)
  for (const decision of decisions) {
    if (!decision.changed) continue
    db.update(commitments)
      .set({ status: decision.status })
      .where(eq(commitments.id, decision.id))
      .run()
  }
  return decisions
}

/**
 * Create a new commitment contract.
 */
export function createCommitment(
  input: CreateCommitmentInput,
  opts: { db?: LearningHubDB; ownerId?: string | null } = {},
): CommitmentRow {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(commitments)
    .values({
      ownerId: opts.ownerId ?? null,
      title: input.title,
      metric: input.metric,
      threshold: input.threshold,
      stakes: input.stakes?.trim() || null,
      endsAt: input.endsAt?.trim() || null,
    })
    .returning()
    .all()

  return row!
}

/**
 * Update an existing commitment contract.
 */
/**
 * Whose row a write may touch (#7839).
 *
 * A row with no owner is the install's own, and `includeUnowned` is what a caller with no workspace
 * seat passes: on that install there is nobody else the row could belong to. A member excludes those
 * rows, because on a multi-seat install nothing on them says whose they are and handing one to a
 * member is the leak this column exists to stop.
 */
function commitmentOwnedBy(ownerId: string | null, includeUnowned: boolean) {
  if (ownerId === null) return isNull(commitments.ownerId)
  return includeUnowned
    ? or(eq(commitments.ownerId, ownerId), isNull(commitments.ownerId))
    : eq(commitments.ownerId, ownerId)
}

export function updateCommitment(
  id: number,
  input: PatchCommitmentInput,
  opts: { db?: LearningHubDB; ownerId?: string | null; includeUnowned?: boolean } = {},
): CommitmentRow | null {
  const db = opts.db ?? getDb()
  const owned = commitmentOwnedBy(opts.ownerId ?? null, opts.includeUnowned ?? false)
  const [existing] = db
    .select()
    .from(commitments)
    .where(and(eq(commitments.id, id), owned))
    .limit(1)
    .all()
  if (!existing) return null

  // Rewriting the title changes the row's natural key: tombstone the old key so the other devices
  // follow the edit instead of keeping the stale row (LSYN-006/LSYN-020).
  const commitKeyChange = pendingKeyChangeTombstone('commitments', id, db.$client)
  const [row] = db
    .update(commitments)
    .set({
      title: input.title !== undefined ? input.title.trim() || existing.title : existing.title,
      metric: input.metric ?? existing.metric,
      threshold: input.threshold ?? existing.threshold,
      stakes: input.stakes !== undefined ? input.stakes?.trim() || null : existing.stakes,
      status: input.status ?? existing.status,
      endsAt: input.endsAt !== undefined ? input.endsAt?.trim() || null : existing.endsAt,
    })
    .where(and(eq(commitments.id, id), owned))
    .returning()
    .all()

  if (row) commitKeyChange(row as unknown as Record<string, unknown>)
  return row ?? null
}

/**
 * Delete a commitment by id.
 */
export function deleteCommitment(
  id: number,
  opts: { db?: LearningHubDB; ownerId?: string | null; includeUnowned?: boolean } = {},
): boolean {
  const db = opts.db ?? getDb()
  const commit = pendingTombstone('commitments', id, opts.db)
  const owned = commitmentOwnedBy(opts.ownerId ?? null, opts.includeUnowned ?? false)
  const res = db
    .delete(commitments)
    .where(and(eq(commitments.id, id), owned))
    .run()
  if (res.changes > 0) commit()
  return res.changes > 0
}
