/**
 * Certificates for a closed sitting (spec 24.38 ARE-329, 24.63 ARE-486..491).
 *
 * GET  /api/exam-attempts/certificates?attemptId=N - what this sitting has issued, with the code a
 *      learner can copy and the state each one is in.
 * POST /api/exam-attempts/certificates - issue one from the stored score. Refused on a running
 *      sitting, on a sitting with no stored score, when the issuer requires a pass and it was not
 *      passed, and when a live certificate already exists (a revoked one may be re-issued).
 *
 * The random code comes from the runtime's own CSPRNG (`randomCodeBytes`), never from an id or a date.
 */
import * as examCertificatesRepo from '@learning-hub/db/repos/exam-certificates'
import * as examDisputesRepo from '@learning-hub/db/repos/exam-disputes'
import { randomCodeBytes, type CertificateRule } from '@learning-hub/core/exam-profiles'
import { z } from 'zod'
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
  rule: z.enum(['single_sitting', 'best_of_paper', 'latest_of_paper']).default('single_sitting'),
  requirePassed: z.boolean().default(true),
})

function attemptOr404(attemptId: number, workspaceId: string | null) {
  const attempt = examDisputesRepo.attemptInWorkspace(attemptId, workspaceId)
  if (!attempt) throw new ApiError(404, 'Sitting not found')
  return attempt
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const attemptId = Number(new URL(req.url).searchParams.get('attemptId') ?? '')
  if (!Number.isInteger(attemptId) || attemptId <= 0) throw new ApiError(400, 'Invalid attemptId')
  attemptOr404(attemptId, workspaceId)
  return Response.json({
    certificates: examCertificatesRepo.listCertificatesForAttempt(attemptId, { workspaceId }),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { capability: 'exam.sit' })
  const workspaceId = examWorkspace(principal)
  const body = await readJson(req, bodySchema)
  attemptOr404(body.attemptId, workspaceId)
  const result = examCertificatesRepo.issueCertificateForAttempt(body.attemptId, {
    workspaceId,
    rule: body.rule as CertificateRule,
    requirePassed: body.requirePassed,
    random: randomCodeBytes(16),
    issuedBy: principal.actorId,
  })
  if (!result.ok) {
    // Both fields: the transport reads `code` from `code`, and `error` keeps the string it always was.
    return Response.json({ error: result.code, code: result.code }, { status: 409 })
  }
  return Response.json({ certificate: result.certificate }, { status: 201 })
})
