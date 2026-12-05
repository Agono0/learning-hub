/**
 * Link event log storage (spec 05.23 KNW-370..374).
 *
 * recordLinkEvents writes add/remove rows in the caller's transaction
 * with the link write (rule 5); backfillLinkEvents reads the stored page
 * links once and marks what it writes (rule 3). Events carry ids only,
 * never link text (rule 6). The log is local-only (rule 7), and account
 * deletion swaps the actor for the core replacement (rule 8).
 */
import { and, asc, eq, gte, lte } from 'drizzle-orm'
import {
  DELETED_ACTOR,
  foldExpiredEvents,
  graphAt,
  growthSeries,
  type GrowthPoint,
  type HistoricalGraph,
  type LinkEvent,
  type MonthlyLinkCount,
} from '@learning-hub/core/knowledge-graph/index'
import { getDb, type LearningHubDB } from '../client'
import { linkEvents, workspacePageLinks, workspacePages } from '../schema'

function toEvent(row: typeof linkEvents.$inferSelect): LinkEvent {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    sourceId: row.sourceId,
    targetId: row.targetId,
    kind: row.kind,
    actorId: row.actorId,
    createdAt: row.createdAt,
    backfilled: row.backfilled,
  }
}

export interface LinkEventInput {
  sourceId: string
  targetId: string | null
  kind: 'add' | 'remove'
  actorId: string
}

let eventSeq = 0

/**
 * Append events for a link change. Call inside the same transaction as
 * the link write (KNW-370 rule 5). `now` is injectable for tests.
 */
export function recordLinkEvents(
  workspaceId: string,
  inputs: readonly LinkEventInput[],
  now = Date.now(),
  db: LearningHubDB = getDb(),
): void {
  for (const input of inputs) {
    eventSeq += 1
    db.insert(linkEvents)
      .values({
        id: `le-${now}-${eventSeq}`,
        workspaceId,
        sourceId: input.sourceId,
        targetId: input.targetId,
        kind: input.kind,
        actorId: input.actorId,
        createdAt: now,
        backfilled: false,
      })
      .run()
  }
}

/** Read the log of a workspace, oldest first. */
export function listLinkEvents(workspaceId: string, db: LearningHubDB = getDb()): LinkEvent[] {
  return db
    .select()
    .from(linkEvents)
    .where(eq(linkEvents.workspaceId, workspaceId))
    .orderBy(asc(linkEvents.createdAt), asc(linkEvents.id))
    .all()
    .map(toEvent)
}

/**
 * Backfill (KNW-370 rule 3): every stored page link becomes an `add`
 * event marked backfilled, dated at the source page's creation (the only
 * stored upper bound; the exact link time was never recorded, so history
 * before the log start stays marked incomplete per rule 4). Idempotent:
 * skips the workspace when backfilled rows already exist.
 */
export function backfillLinkEvents(
  workspaceId: string,
  actorId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): number {
  const existing = db
    .select({ id: linkEvents.id })
    .from(linkEvents)
    .where(and(eq(linkEvents.workspaceId, workspaceId), eq(linkEvents.backfilled, true)))
    .all()
  if (existing.length > 0) return 0
  const links = db
    .select({
      sourceId: workspacePageLinks.sourcePageId,
      targetId: workspacePageLinks.targetPageId,
    })
    .from(workspacePageLinks)
    .all()
  const pageIds = new Set(
    db
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .map((p) => p.id),
  )
  const created = new Map(
    db
      .select({ id: workspacePages.id, createdAt: workspacePages.createdAt })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .map((p) => [p.id, p.createdAt]),
  )
  const seen = new Set<string>()
  let written = 0
  for (const l of links) {
    if (!pageIds.has(l.sourceId) || !l.targetId) continue
    const key = `${l.sourceId}>${l.targetId}`
    if (seen.has(key)) continue
    seen.add(key)
    eventSeq += 1
    db.insert(linkEvents)
      .values({
        id: `le-backfill-${workspaceId}-${eventSeq}`,
        workspaceId,
        sourceId: l.sourceId,
        targetId: l.targetId,
        kind: 'add',
        actorId,
        createdAt: created.get(l.sourceId) ?? now,
        backfilled: true,
      })
      .run()
    written += 1
  }
  return written
}

/** The graph as of a date (KNW-371 rule 2), from the log only. */
export function storedGraphAt(
  workspaceId: string,
  at: number,
  db: LearningHubDB = getDb(),
): HistoricalGraph {
  return graphAt(listLinkEvents(workspaceId, db), at)
}

/** Growth series for the stats panel (KNW-373), 24 months at most. */
export function storedGrowthStats(
  workspaceId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): GrowthPoint[] {
  const pages = db
    .select({ id: workspacePages.id, createdAt: workspacePages.createdAt })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  return growthSeries(
    listLinkEvents(workspaceId, db),
    new Map(pages.map((p) => [p.id, p.createdAt])),
    now,
  )
}

/**
 * Retention fold (KNW-370 rule 2): events older than 2 years are removed
 * and their monthly counts returned for the caller's snapshot table.
 */
export function foldLinkEventRetention(
  workspaceId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): MonthlyLinkCount[] {
  const events = listLinkEvents(workspaceId, db)
  const { kept, folded } = foldExpiredEvents(events, now)
  if (folded.length === 0) return []
  const keepIds = new Set(kept.map((e) => e.id))
  for (const e of events) {
    if (!keepIds.has(e.id)) db.delete(linkEvents).where(eq(linkEvents.id, e.id)).run()
  }
  return folded
}

/** Account deletion replaces the actor (KNW-370 rule 8). */
export function anonymizeLinkEventActor(
  workspaceId: string,
  actorId: string,
  db: LearningHubDB = getDb(),
): number {
  db.update(linkEvents)
    .set({ actorId: DELETED_ACTOR })
    .where(and(eq(linkEvents.workspaceId, workspaceId), eq(linkEvents.actorId, actorId)))
    .run()
  return 0
}

/** Read events in a window, for the cluster compare route (KNW-374). */
export function linkEventsBetween(
  workspaceId: string,
  from: number,
  to: number,
  db: LearningHubDB = getDb(),
): LinkEvent[] {
  return db
    .select()
    .from(linkEvents)
    .where(
      and(
        eq(linkEvents.workspaceId, workspaceId),
        gte(linkEvents.createdAt, from),
        lte(linkEvents.createdAt, to),
      ),
    )
    .orderBy(asc(linkEvents.createdAt))
    .all()
    .map(toEvent)
}
