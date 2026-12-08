/**
 * Learning HUB, capture usage and review list (spec 17 file 25, RLS-004 and RLS-005).
 *
 * Reads only. `captureUsage` counts what the quota page shows: captures made since a given local
 * day start, and the stored capture size in all (UTF-8 bytes of the text, source title and URL).
 * `unfiledCaptures` is the weekly review's source list: new captures that are not filed to a
 * course, accepted or discarded. Whether a capture may be stored, and what the weekly prompt says,
 * are the core modules `capture/quotas` and `capture/weekly-review`.
 */
import { and, asc, eq, gte, isNull, or, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { quickCaptures } from '../schema'
import { captureViewerWhere, type CaptureViewer } from './capture-viewer'

type Opts = { db?: LearningHubDB }

/** Items made at or after `dayStartIso`, and the total bytes of capture text in the table. */
export function captureUsage(
  dayStartIso: string,
  opts: Opts = {},
): { itemsToday: number; totalBytes: number } {
  const db = opts.db ?? getDb()
  const today = db
    .select({ n: sql<number>`count(*)` })
    .from(quickCaptures)
    .where(gte(quickCaptures.createdAt, dayStartIso))
    .get()
  const size = db
    .select({
      bytes: sql<number>`coalesce(sum(length(cast(${quickCaptures.text} as blob)) + length(cast(coalesce(${quickCaptures.sourceTitle}, '') as blob)) + length(cast(coalesce(${quickCaptures.sourceUrl}, '') as blob))), 0)`,
    })
    .from(quickCaptures)
    .get()
  return { itemsToday: Number(today?.n ?? 0), totalBytes: Number(size?.bytes ?? 0) }
}

/** New captures with no course, oldest first. A null triage state reads as new. */
export function unfiledCaptures(
  limit: number,
  viewer: CaptureViewer,
  opts: Opts = {},
): { id: number; text: string; createdAt: string }[] {
  const db = opts.db ?? getDb()
  return db
    .select({ id: quickCaptures.id, text: quickCaptures.text, createdAt: quickCaptures.createdAt })
    .from(quickCaptures)
    .where(
      and(
        or(isNull(quickCaptures.triageState), eq(quickCaptures.triageState, 0)),
        or(isNull(quickCaptures.course), eq(quickCaptures.course, '')),
        captureViewerWhere(viewer),
      ),
    )
    .orderBy(asc(quickCaptures.createdAt), asc(quickCaptures.id))
    .limit(limit)
    .all()
}
