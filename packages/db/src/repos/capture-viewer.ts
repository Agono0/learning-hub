/**
 * Who may see a capture.
 *
 * A capture belongs to the member who captured it. The workspace owner also reaches the rows that predate
 * ownership (`owner_id` NULL), which is what the single-user era left behind. Stated once here, as a SQL
 * condition and as a row predicate, so a list and a by-id read cannot disagree about who owns what.
 */
import { eq, isNull, or } from 'drizzle-orm'
import { quickCaptures } from '../schema'

export type CaptureViewer = { actorId: string; isOwner: boolean }

/** The rule as SQL, for the list queries. */
export function captureViewerWhere(viewer: CaptureViewer) {
  return viewer.isOwner
    ? or(eq(quickCaptures.ownerId, viewer.actorId), isNull(quickCaptures.ownerId))
    : eq(quickCaptures.ownerId, viewer.actorId)
}

/** The rule for one row already in hand. */
export function captureInViewerScope(
  row: { ownerId: string | null },
  viewer: CaptureViewer,
): boolean {
  return row.ownerId === viewer.actorId || (row.ownerId === null && viewer.isOwner)
}
