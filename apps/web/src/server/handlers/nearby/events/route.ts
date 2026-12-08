/**
 * /api/nearby/events (spec 26-local-sync LSYN-030).
 *
 * The read side of the history-event stream: a listener resumes from the cursor it last saw and
 * asks for one bounded page. Nothing here reads the whole table; a listener that has been away
 * pages through, and a cursor that does not fit the stream is an error rather than an empty page.
 *
 * GET ?cursor=seq:N&limit=50   events after the cursor, one page, plus the next cursor. It also
 *                               reports the held-queue state (`heldStream`) for the panel.
 * POST                          one poll of the held-event queue on its own: what the stream says
 *                               has arrived is released, what has not stays held, and a gap is
 *                               reported. It does not run the history sweep.
 */
import * as syncEventsRepo from '@learning-hub/db/repos/sync-events'
import { ApiError, withRoute } from '@/lib/api'
import { pollHeldEvents } from '@/server/nearby/held-event-listener'
import { heldEventQueue } from '@/server/nearby/held-event-singleton'
import { runHistoryMaintenance } from '@/server/nearby/history-maintenance'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requireOwnerPrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const cursor = url.searchParams.get('cursor')
  const rawLimit = url.searchParams.get('limit')
  const limit = rawLimit === null ? undefined : Number(rawLimit)
  if (limit !== undefined && (!Number.isFinite(limit) || limit < 1)) {
    throw new ApiError(422, 'limit must be a positive number')
  }
  // The held-event listener reads the same stream under its own cursor. A gap means this device
  // missed changes from another device; it is reported to the caller rather than swallowed, and the
  // listener restarts where replaying is safe. See held-event-listener.ts for why each case is
  // handled the way it is.
  let heldStream: { gap: string | null; stillHeld: number; released: number } = {
    gap: null,
    stillHeld: 0,
    released: 0,
  }
  // The sweep rides this poll; the caller only hears about it on the poll that ran it.
  let maintenance: ReturnType<typeof runHistoryMaintenance> | null = null
  try {
    const held = pollHeldEvents({ queue: heldEventQueue, limit: 20 })
    // Stopgap only: retention must not be a side effect of a key's read. A scheduled retention
    // path would make this read pure; until one exists, only a signed-in session runs the sweep.
    // The workspace comes from the principal so the sweep can ask whether a hold pauses retention
    // (#6371); a local install has none, and then there is no hold that could name this data.
    if (principal.via !== 'api_key')
      maintenance = runHistoryMaintenance({ workspaceId: principal.workspaceId })
    // `cursor-missing` is a first run, not a loss: the listener reads from the start and replays,
    // which skips nothing, so the panel is not told anything is missing. Every other reason means
    // the listener and the stream disagreed, and changes may not have arrived.
    const lost = held.gap !== null && held.gap.reason !== 'cursor-missing'
    heldStream = {
      gap: lost && held.gap !== null ? held.gap.reason : null,
      stillHeld: held.stillHeld,
      released: held.released.length,
    }
  } catch {
    heldStream = { gap: 'read-failed', stillHeld: 0, released: 0 }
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
      heldStream,
      ...(maintenance?.ran ? { maintenance } : {}),
    })
  } catch (err) {
    // A malformed or past-the-end cursor is a disagreement between listener and stream; say it.
    throw new ApiError(422, err instanceof Error ? err.message : 'event stream read failed')
  }
})

export const POST = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.edit' })
  const poll = pollHeldEvents({ queue: heldEventQueue })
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
  })
})
