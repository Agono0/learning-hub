/**
 * /api/onboarding/placement — the optional placement check (spec 20.7, LMS-081).
 *
 * GET ?courseId=  → the check: items without their answers, the stated minutes and item cap, the
 *                   retake state, the learner's latest result and where a skip starts.
 * POST { courseId, answers: { [itemKey]: answer } } → grades on the server, keeps the result and
 *                   answers it with the `placement.check.completed` event record. One retake, no sooner than 7 days later.
 * POST { courseId, skip: true } → writes nothing (rule 8) and answers the first lesson, which is
 *                   where a learner who skips starts. Skipping is never an error.
 *
 * Nothing here locks a lesson: the check only decides which unit the plan schedules first.
 */
import { z } from 'zod'
import { jsonError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { placementOffer, recordPlacement } from '@learning-hub/db/repos/placement'
import { PLACEMENT_RESULT_NOTES, placementCompletedEvent } from '@learning-hub/core/courses'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ courseId: z.coerce.number().int().positive() })

const bodySchema = z.union([
  z.object({ courseId: z.number().int().positive(), skip: z.literal(true) }),
  z.object({
    courseId: z.number().int().positive(),
    skip: z.literal(false).optional(),
    answers: z.record(z.string().max(40), z.unknown()),
  }),
])

const REFUSALS = {
  unknown_course: [404, 'Unknown course'],
  not_open: [409, 'This course is not open'],
  no_check: [404, 'This course has no placement check'],
  too_soon: [409, 'The check can be retaken after 7 days'],
  nothing_answered: [400, 'Answer at least one item'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { courseId } = readQuery(req, querySchema)
  const offer = placementOffer(principal.actorId, courseId)
  if (!offer.ok) {
    const [status, message] = REFUSALS[offer.error]
    return jsonError(status, message, undefined, offer.error)
  }
  return Response.json({ ...offer, notes: PLACEMENT_RESULT_NOTES })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, bodySchema)
  if ('skip' in body && body.skip === true) {
    const offer = placementOffer(principal.actorId, body.courseId)
    if (!offer.ok) {
      const [status, message] = REFUSALS[offer.error]
      return jsonError(status, message, undefined, offer.error)
    }
    // Skipping is an answer, not a write: no row, no result, the course starts at its first lesson.
    return Response.json({ skipped: true, firstLesson: offer.firstLesson })
  }
  const answers = 'answers' in body ? body.answers : {}
  const saved = recordPlacement(principal.actorId, body.courseId, answers)
  if (!saved.ok) {
    const [status, message] = REFUSALS[saved.error]
    return jsonError(
      status,
      message,
      saved.error === 'too_soon' ? { opensAt: saved.opensAt } : undefined,
      saved.error,
    )
  }
  // The event carries the course and two counts and nothing else; a skip emits none (no check was taken).
  const event = placementCompletedEvent({
    courseId: body.courseId,
    correctCount: saved.result.correctCount,
    itemCount: saved.result.itemCount,
    at: saved.result.createdAt,
  })
  return Response.json({
    skipped: false,
    result: saved.result,
    notes: PLACEMENT_RESULT_NOTES,
    event,
  })
})
