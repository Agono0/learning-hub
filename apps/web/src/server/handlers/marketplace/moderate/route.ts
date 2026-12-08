/**
 * /api/marketplace/moderate (spec 07.03 MKT-202 and MKT-205, migration 297).
 *
 * POST { actionId, itemId, action, reason?, note? } -> { ok, action }
 *   400 { error, code, path } for an action outside the list, or a takedown without a policy reason
 *       and a note of at least twenty characters
 *
 * The reviewer is the session's actor, and every decision is recorded with it and its time, so the
 * moderation log can always answer who decided what. Only an allowlist grant may decide: before
 * this, any signed-in person could hide or remove anything (workspace rule 11). A retry with the same action id returns the
 * row it already wrote instead of logging the decision twice.
 */
import { z } from 'zod'
import { takedownProblem, type TakedownReason } from '@learning-hub/core/online/moderation'
import { recordAction, ReportConflictError } from '@learning-hub/db/repos/marketplace-trust'
import { readJson, withRoute } from '@/lib/api'
import { safeMessage } from '@/server/handlers/errors'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { moderationRefusal } from '../moderator'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const ACTIONS = ['hide', 'restore', 'remove', 'takedown'] as const

const postSchema = z.object({
  actionId: z.string().min(1).max(80),
  itemId: z.string().min(1).max(120),
  action: z.enum(ACTIONS),
  reason: z.string().max(80).optional(),
  note: z.string().max(2000).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const refusal = moderationRefusal(principal)
  if (refusal) return refusal
  const body = await readJson(req, postSchema)
  if (body.action === 'takedown') {
    const problem = takedownProblem({
      reason: body.reason as TakedownReason,
      note: body.note ?? '',
    })
    if (problem) {
      return Response.json(
        {
          error: 'This takedown cannot be recorded.',
          code: problem,
          path: problem === 'note_too_short' ? 'note' : 'reason',
        },
        { status: 400 },
      )
    }
  }
  try {
    const row = recordAction({
      actionId: body.actionId,
      itemId: body.itemId,
      action: body.action,
      reviewer: principal.actorId,
      reason: body.reason,
      note: body.note,
    })
    return Response.json({ ok: true, action: row })
  } catch (error) {
    if (error instanceof ReportConflictError) {
      return Response.json(
        { error: safeMessage(error), code: 'invalid', path: 'action' },
        { status: 400 },
      )
    }
    throw error
  }
})
