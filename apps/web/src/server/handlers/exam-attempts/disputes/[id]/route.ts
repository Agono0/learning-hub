/**
 * One dispute: claim it, withdraw it, decide it, or appeal it (spec 24/14 ARE-167..172, 24.74).
 *
 * POST /api/exam-attempts/disputes/{id} - { action, as, outcome?, reason?, credit? }.
 *
 * Which side of the desk the caller is on is the request's `as`, and the grader side needs
 * `content.edit`: the queue is a workspace surface, not a learner one. (S5 owns the capability
 * vocabulary; when it adds a grading capability this check names it.) The core state machine owns
 * every refusal (`already_decided`, `same_decider`, `illegal_transition`, `reason_required`,
 * `bad_credit`), so this route never invents one.
 *
 * A decision that moves a question's credit writes the next result version and revokes any
 * certificate issued from the old score (ARE-486 rule 4); a rejection writes the decision only.
 */
import * as examCertificatesRepo from '@learning-hub/db/repos/exam-certificates'
import * as examDisputesRepo from '@learning-hub/db/repos/exam-disputes'
import { hasCapability } from '@learning-hub/core/auth/principal'
import { z } from 'zod'
import type { DisputeAction } from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { examRequest } from '../../../exam-profiles/_shared'

const bodySchema = z.object({
  action: z.enum(['begin_review', 'withdraw', 'decide', 'escalate']),
  as: z.enum(['learner', 'grader']).default('learner'),
  outcome: z.enum(['upheld', 'rejected', 'partially_upheld']).default('rejected'),
  reason: z.string().max(2000).default(''),
  credit: z.coerce.number().min(0).max(1).default(0),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { principal, workspaceId } = await examRequest(req)
  const raw = Number((await ctx.params).id)
  if (!Number.isInteger(raw) || raw <= 0) throw new ApiError(400, 'Invalid id')
  const body = await readJson(req, bodySchema)
  if (body.as === 'grader' && !(principal.isOwner || hasCapability(principal, 'content.edit'))) {
    throw new ApiError(403, 'Not allowed', undefined, 'not_the_grader')
  }
  const result = examDisputesRepo.actOnDispute(
    raw,
    body.action as DisputeAction,
    {
      actor: { role: body.as, id: principal.actorId },
      outcome: body.outcome,
      reason: body.reason,
      credit: body.credit,
    },
    workspaceId,
  )
  if (!result.ok) {
      return Response.json(
        {
          // Both fields: the transport reads `code`, and `error` stays the human sentence.
          error: result.code,
          code: result.code,
          ...(result.params ? { detail: { params: result.params } } : {}),
        },
        { status: 409 },
      )
  }
  // A regrade retires what an already-shared code answered: revoked, with its reason class.
  const revoked =
    result.resultVersion !== null
      ? examCertificatesRepo.revokeCertificatesForAttempt(result.dispute.attemptId, 'score_changed', {
          workspaceId,
        })
      : 0
  return Response.json({
    dispute: result.dispute,
    decision: result.decision,
    resultVersion: result.resultVersion,
    revokedCertificates: revoked,
  })
})
