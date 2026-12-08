/**
 * Flags and disputes on one sitting (spec 24/14 ARE-166..173, 24.38 ARE-330).
 *
 * GET  /api/exam-attempts/disputes?attemptId=N - the flags the learner left, every dispute with its
 *      decisions, the summary a result page prints, and the appeal window's state.
 * POST /api/exam-attempts/disputes - `action: 'flag'` marks a question (while sitting or after), and
 *      `action: 'open'` opens a dispute on one question of a closed sitting.
 *
 * A sitting is reached only from the workspace the request acts in, so a key pinned to workspace A
 * cannot flag or dispute workspace B's sitting. A flag writes one row and changes no score; opening a
 * dispute is refused by the core state machine with its own code, and that code is what the screen
 * shows, so "the window closed" never reads as "you are not allowed".
 */
import * as examCertificatesRepo from '@learning-hub/db/repos/exam-certificates'
import * as examDisputesRepo from '@learning-hub/db/repos/exam-disputes'
import { z } from 'zod'
import {
  DEFAULT_APPEAL_WINDOW_DAYS,
  appealWindowState,
  summarizeDisputes,
  type DisputeActor,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../../exam-profiles/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const bodySchema = z.object({
  attemptId: z.coerce.number().int().positive(),
  cardId: z.coerce.number().int().positive(),
  action: z.enum(['flag', 'open']),
  kind: z.string().max(40).optional(),
  note: z.string().max(500).optional(),
  reason: z.string().max(2000).optional(),
  evidence: z.array(z.string().max(300)).max(20).optional(),
})

/** The sitting, or the 404 the screen shows. */
function attemptOr404(attemptId: number, workspaceId: string | null) {
  const attempt = examDisputesRepo.attemptInWorkspace(attemptId, workspaceId)
  if (!attempt) throw new ApiError(404, 'Sitting not found')
  return attempt
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const params = new URL(req.url).searchParams
  // The grader's queue: every dispute waiting on someone in this workspace (ARE-470).
  if (params.get('queue') === '1') {
    return Response.json({ queue: examDisputesRepo.listDisputeQueue(workspaceId) })
  }
  const raw = params.get('attemptId') ?? ''
  const attemptId = Number(raw)
  if (!Number.isInteger(attemptId) || attemptId <= 0) {
    throw new ApiError(400, 'Invalid attemptId')
  }
  const attempt = attemptOr404(attemptId, workspaceId)
  const disputes = examDisputesRepo.listAttemptDisputes(attemptId, { workspaceId })
  const publishedAtMs = new Date(attempt.submittedAt ?? attempt.endsAt).getTime()
  return Response.json({
    attemptId,
    flags: examDisputesRepo.listQuestionFlags(attemptId, { workspaceId }),
    disputes,
    summary: summarizeDisputes(disputes),
    // The deadline the learner reads, from the same window the teacher sets (ARE-169 rule 2).
    appeal: appealWindowState(
      publishedAtMs,
      { kind: 'days', days: DEFAULT_APPEAL_WINDOW_DAYS },
      [],
      Date.now(),
    ),
    certificates: examCertificatesRepo.listCertificatesForAttempt(attemptId, { workspaceId }),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { capability: 'exam.sit' })
  const workspaceId = examWorkspace(principal)
  const body = await readJson(req, bodySchema)
  const attempt = attemptOr404(body.attemptId, workspaceId)
  const actor: DisputeActor = { role: 'learner', id: principal.actorId }
  if (body.action === 'flag') {
    const result = examDisputesRepo.recordQuestionFlag(
      attempt.id,
      { cardId: body.cardId, kind: body.kind, note: body.note, actor },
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
    return Response.json({ flag: result.flag }, { status: 201 })
  }
  const result = examDisputesRepo.openDisputeOnAttempt(
    attempt.id,
    { cardId: body.cardId, reason: body.reason ?? '', evidence: body.evidence, actor },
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
  return Response.json({ dispute: result.dispute }, { status: 201 })
})
