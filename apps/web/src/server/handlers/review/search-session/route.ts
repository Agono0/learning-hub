/**
 * /api/review/search-session — start a review session from a saved search (spec 10.57, RQS-001/002).
 *
 * POST { name } or { query }, { mode: 'count' | 'practice', order?, cap? }
 *   -> { ok, session: { name, query, mode, order, cap, queue, excluded }, href }
 *
 * The route is the only place that touches the database for this feature, and it writes nothing: the
 * query runs NOW (RQS-002 rule 1: never at save time, so the queue is the query's current answer), the
 * cards come back from the ordinary search engine, and the core module (`review/search-session`) applies
 * the mode, the exclusions, the cap and the order. `href` is built here so the two modes cannot drift
 * apart: a counting session is an ordinary review (`/review?cardIds=…`, which writes the real log and
 * runs the real scheduler, RQS-001 rule 2) and a practice session is `/practice?cardIds=…`, which leaves
 * no trace (rule 3).
 *
 * A saved search is looked up by name because the name is its identity (migration 229, QRY-001); the
 * query is read from the stored row at start, which is the whole point of storing nothing but the query.
 *
 * Errors carry a stable `code` (the core `SearchSessionError`) so the client localizes without matching
 * English text: `empty-query`, `empty-result`, `all-excluded`, `cap-too-high`, `cap-too-low`,
 * `unknown-search`, plus zod's `bad-body`.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { searchAll } from '@learning-hub/db/repos/search'
import { cards } from '@learning-hub/db/schema/01-content'
import * as savedSearchesRepo from '@learning-hub/db/repos/saved-searches'
import { planSearchSession } from '@learning-hub/core/review/search-session'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { db } from '@/lib/db'
import { installHoldsOneSeat, overlaySeatSchedule } from '@learning-hub/db/repos/card-learner-state'
import { seatScope } from '@/server/seat-scope'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** Most hits one query may contribute; the core cap (50) is what actually bounds the session. */
const HIT_LIMIT = 100

const bodySchema = z.object({
  /** The saved search to run. One of `name` or `query` is required. */
  name: z.string().max(200).optional(),
  query: z.string().max(200).optional(),
  mode: z.enum(['count', 'practice']),
  order: z.enum(['stale', 'newest', 'shuffled']).optional(),
  /** A learner may lower the cap for this session only; the core module refuses a raise. */
  cap: z.number().int().min(1).max(500).optional(),
})

export const POST = withRoute(async (req: Request) => {
  // A member seat runs a search session over their own schedule (#6794): `study.state` is held by
  // `editor` for the review surface's sake, and the queue below is overlaid with the seat's row.
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const seat = seatScope(principal)
  // The queue is built from the caller's own workspace. A search that is not narrowed answers with
  // every workspace's cards, and a session built from those persists, which is worse than a read
  // that answers wide (#7867). An unpinned owner (a null workspace) keeps the install-wide read it
  // has always had, rather than being narrowed to the rows that carry no workspace.
  const workspaceId = principal.workspaceId
  const body = await readJson(req, bodySchema)

  // The stored row is the source of truth for the query; a caller-supplied query is the
  // "widen the search" path the empty state offers, and never replaces a stored one.
  let query = body.query?.trim() ?? ''
  let name = body.name?.trim() ?? ''
  if (body.name) {
    // A saved search's name is typed by whoever saved it, and names carry private terms - "the deck
    // I'm embarrassed about" is a search someone wrote for themselves. The query it runs is bounded
    // by what the reader can read; the name is bounded by nothing, so the install's list is not a
    // member's to read (#6794). Until `saved_searches` carries an actor a member cannot resolve one
    // by name, and the refusal reuses this route's own `unknown-search` shape rather than inventing
    // a new error.
    const stored =
      seat.kind === 'actor'
        ? undefined
        : savedSearchesRepo.listSavedSearches().find((s) => s.name === body.name)
    if (!stored) return Response.json({ ok: false, code: 'unknown-search' }, { status: 404 })
    query = stored.query
    name = stored.name
  }
  if (query === '') return Response.json({ ok: false, code: 'empty-query' }, { status: 400 })

  // The queue is the query's answer this time. Only card hits matter here, and the hit order is the
  // search engine's relevance order, which the session then replaces with its own stated order.
  const found = searchAll(db, query, HIT_LIMIT, {
    kind: 'card',
    workspaceId: workspaceId ?? undefined,
  })
  const hitIds = found.hits.map((hit) => hit.id)
  const hitRows = hitIds.length
    ? await db
        .select({
          id: cards.id,
          due: cards.due,
          reps: cards.reps,
          lastReview: cards.lastReview,
          createdAt: cards.createdAt,
          suspended: cards.suspended,
          buryUntil: cards.buryUntil,
        })
        .from(cards)
        .where(
          workspaceId === null
            ? inArray(cards.id, hitIds)
            : and(inArray(cards.id, hitIds), eq(cards.workspaceId, workspaceId)),
        )
    : []
  // The session's count and its order read the schedule, so a member plans over their own row
  // rather than the install's (#6794): a card the owner put months out is still new to them.
  const rows =
    seat.kind === 'actor'
      ? overlaySeatSchedule(hitRows, {
          seat: seat.actorId,
          singleSeat: installHoldsOneSeat(db),
          now: new Date(),
          handle: db,
        })
      : hitRows

  const planned = planSearchSession({
    name,
    query,
    mode: body.mode,
    order: body.order,
    cap: body.cap,
    cards: rows,
  })
  if (!planned.ok) {
    // 409 for the two "the search answered but the session cannot start" cases, so the screen can
    // offer widening the search (`empty-result`) or practising instead (`all-excluded`).
    const status = planned.error === 'empty-result' || planned.error === 'all-excluded' ? 409 : 400
    return Response.json({ ok: false, code: planned.error }, { status })
  }

  const { session } = planned
  const ids = session.queue.join(',')
  const href = session.mode === 'count' ? `/review?cardIds=${ids}` : `/practice?cardIds=${ids}`
  return Response.json({ ok: true, session, href })
})
