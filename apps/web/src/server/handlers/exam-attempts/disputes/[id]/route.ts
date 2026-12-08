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
import { CREDIT_MAX, CREDIT_MIN, type DisputeAction } from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../../../exam-profiles/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'exam.sit'],
} as const

const bodySchema = z.object({
  action: z.enum(['begin_review', 'withdraw', 'decide', 'escalate']),
  as: z.enum(['learner', 'grader']).default('learner'),
  outcome: z.enum(['upheld', 'rejected', 'partially_upheld']).default('rejected'),
  reason: z.string().max(2000).default(''),
  // The bounds are checked below rather than in the schema: a schema refusal answers 400 with no
  // code, so the person is told nothing about the credit (#3946). The status stays 400, because a
  // credit out of range is bad input rather than a refusal by the domain.
  credit: z.coerce.number().default(0),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requireSessionOnly(req, { capability: 'exam.sit' })
  const workspaceId = examWorkspace(principal)
  const raw = Number((await ctx.params).id)
  if (!Number.isInteger(raw) || raw <= 0) throw new ApiError(400, 'Invalid id')
  const body = await readJson(req, bodySchema)
  if (body.as === 'grader' && !(principal.isOwner || hasCapability(principal, 'content.edit'))) {
    throw new ApiError(403, 'Not allowed', undefined, 'not_the_grader')
  }
  if (body.credit < CREDIT_MIN || body.credit > CREDIT_MAX) {
    return Response.json(
      {
        error: 'bad_credit',
        code: 'bad_credit',
        detail: { params: { min: CREDIT_MIN, max: CREDIT_MAX } },
      },
      { status: 400 },
    )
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
      },
      { status: 409 },
    )
  }
  // A regrade retires what an already-shared code answered: revoked, with its reason class.
  const revoked =
    result.resultVersion !== null
      ? examCertificatesRepo.revokeCertificatesForAttempt(
          result.dispute.attemptId,
          'score_changed',
          {
            workspaceId,
          },
        )
      : 0
  return Response.json({
    dispute: result.dispute,
    decision: result.decision,
    resultVersion: result.resultVersion,
    revokedCertificates: revoked,
  })
})
