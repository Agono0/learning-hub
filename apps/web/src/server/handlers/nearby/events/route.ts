/**
 * /api/nearby/events (spec 26-local-sync LSYN-030).
 *
 * The read side of the history-event stream: a listener resumes from the cursor it last saw and
 * asks for one bounded page. Nothing here reads the whole table; a listener that has been away
 * pages through, and a cursor that does not fit the stream is an error rather than an empty page.
 *
 * GET ?cursor=seq:N&limit=50   events after the cursor, one page, plus the next cursor.
 * POST                          one poll of the held-event queue: what the stream says has arrived
 *                               is released, what has not stays held, and a gap is reported. The
 *                               poll also rides the history sweep, so the stream is trimmed on a
 *                               device that is actively syncing (see `history-maintenance.ts`).
 */
import { syncEventsRepo } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { heldEventQueue } from '@/server/nearby/held-event-singleton'
import { pollHeldEvents } from '@/server/nearby/held-event-listener'
import { runHistoryMaintenance } from '@/server/nearby/history-maintenance'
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

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const poll = pollHeldEvents({ queue: heldEventQueue })
  const maintenance = runHistoryMaintenance()
  return Response.json({
    ok: true,
    released: poll.released.map((event) => ({
      id: event.id,
      itemId: event.itemId,
      hlc: event.hlc,
    })),
    appliedNow: poll.appliedNow,
    stillHeld: poll.stillHeld,
    cursor: poll.cursor,
    pages: poll.pages,
    // A listener that lost its place says so here instead of pretending continuity.
    gap: poll.gap,
    // Present only on the poll that ran a sweep, so a caller can log what was trimmed.
    ...(maintenance.ran ? { maintenance } : {}),
  })
})
