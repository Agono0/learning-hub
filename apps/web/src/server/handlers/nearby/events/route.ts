/**
 * /api/nearby/events (spec 26-local-sync LSYN-030).
 *
 * The read side of the history-event stream: a listener resumes from the cursor it last saw and
 * asks for one bounded page. Nothing here reads the whole table; a listener that has been away
 * pages through, and a cursor that does not fit the stream is an error rather than an empty page.
 *
 * GET ?cursor=seq:N&limit=50   events after the cursor, one page, plus the next cursor.
 */
import { syncEventsRepo } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '../access'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const cursor = url.searchParams.get('cursor')
  const rawLimit = url.searchParams.get('limit')
  const limit = rawLimit === null ? undefined : Number(rawLimit)
  if (limit !== undefined && (!Number.isFinite(limit) || limit < 1)) {
    throw new ApiError(422, 'limit must be a positive number')
  }
  try {
    const page = syncEventsRepo.readSyncEvents({ cursor, limit })
    return Response.json({
      ok: true,
      events: page.events.map((row) => ({
        seq: row.seq,
        id: row.id,
        kind: row.kind,
        subjectTable: row.subjectTable,
        subjectId: row.subjectId,
        changed: JSON.parse(row.changed) as string[],
        peerId: row.peerId,
        hlc: row.hlc,
        at: row.at,
      })),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    })
  } catch (err) {
    // A malformed or past-the-end cursor is a disagreement between listener and stream; say it.
    throw new ApiError(422, err instanceof Error ? err.message : 'event stream read failed')
  }
})
