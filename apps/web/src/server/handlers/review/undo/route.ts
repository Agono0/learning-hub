/**
 * /api/review/undo — restore a card row to its PRE-review state (the client
 * posts back the `preReview` snapshot and optional `revlogId` returned by
 * POST /api/review).
 *
 * Strictly append-only (Hard Rule #8): never runs DELETE FROM revlog; instead
 * records an undo tombstone in `revlog_undos` via `undoCardReview`, which
 * derived views (`v_true_retention`, `v_daily_reviews`), analytics, and the
 * FSRS-6 optimizer automatically exclude.
 */
import { z } from 'zod'
import { undoCardReview, UndoConflictError } from '@learning-hub/db/repos/fsrs'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace } from '@/server/deck-scope'
import { undoSeat } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'study.state',
} as const

/** ISO-8601 timestamp as produced by Date.toISOString() (any parseable ISO is accepted). */
const isoTimestamp = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'must be an ISO date string')

const preReviewSchema = z.object({
  id: z.number().int().positive(),
  due: isoTimestamp,
  stability: z.number().min(0),
  difficulty: z.number().min(0).max(10),
  elapsedDays: z.number().int().min(0),
  scheduledDays: z.number().int(),
  reps: z.number().int().min(0),
  lapses: z.number().int().min(0),
  state: z.number().int().min(0).max(3),
  lastReview: isoTimestamp.nullable(),
  learningStep: z.number().int().min(0),
})

const undoBodySchema = z.object({
  cardId: z.number().int().positive(),
  revlogId: z.number().int().positive().optional(),
  preReview: preReviewSchema,
})

export const POST = withRoute(async (req: Request) => {
  // An undo moves the schedule back, so it is a grade write in reverse and asks for the same
  // capability `POST /api/review` asks for. `SCOPE_CAPABILITIES` maps no scope to `study.state`,
  // so no key can hold it: grading and un-grading are a person's actions, not a standing
  // credential's (#3901).
  //
  // A member seat now reaches it (#6794), and the two checks that make that safe are both below and
  // in the repo: `undoCardReview` refuses a member's undo unless the card's newest active review is
  // one that seat wrote, and it restores the snapshot into the seat's own row rather than the
  // install's `cards` columns. Without the second, a member's undo would have moved the owner's
  // schedule back to the member's pre-review state.
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const body = await readJson(req, undoBodySchema)
  if (body.preReview.id !== body.cardId) {
    throw new ApiError(400, 'preReview.id must match cardId')
  }
  // The review being undone belongs to a card the caller can reach (#2421).
  requireCardInWorkspace(body.cardId, principal.workspaceId)

  let undone: ReturnType<typeof undoCardReview>
  try {
    undone = undoCardReview({
      cardId: body.cardId,
      revlogId: body.revlogId,
      preReview: body.preReview,
      seat: undoSeat(principal),
    })
  } catch (err) {
    // Stale / replayed / cross-card undo: the card row was not touched.
    if (err instanceof UndoConflictError) throw new ApiError(409, err.message)
    throw err
  }
  const { card, revlogUndone, revlogId } = undone

  return Response.json({
    ok: true,
    card,
    revlogId,
    revlogUndone,
    revlogDeleted: revlogUndone,
  })
})
