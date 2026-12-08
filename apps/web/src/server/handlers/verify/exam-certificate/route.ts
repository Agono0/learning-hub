/**
 * GET /api/verify/exam-certificate?code=... (spec 24.63 ARE-487, ARE-489). PUBLIC: no account, no
 * session, no workspace.
 *
 * The answer has exactly three states and nothing else: `valid` with the attestation the issuer froze
 * at issue time, `not_valid` for an unknown or mistyped code (the same short answer, no suggestions),
 * and `revoked` with its date and reason class. No learner name, no workspace id, no attempt id, no
 * other result. The body is built by `publicVerificationBody`, field by field, so nothing added
 * upstream can reach a visitor.
 *
 * Codes are random (ARE-486 rule 1), so the set cannot be walked; lookups are still limited per
 * address and overall, and the limit is stated when it is hit. Every answer is `no-store`, `noindex`
 * and `no-referrer`. There is no write and no actor on this route.
 */
import { VERIFY_HEADERS, createVerifyLimiter } from '@learning-hub/core/courses'
import { publicVerificationBody, verificationAnswer } from '@learning-hub/core/exam-profiles'
import * as examCertificatesRepo from '@learning-hub/db/repos/exam-certificates'
import { withRoute } from '@/lib/api'
import { clientHashOf } from '../../forms/guard'

export const access = { public: true, scope: 'public' } as const

const limiter = createVerifyLimiter()

export const GET = withRoute(async (req: Request) => {
  const now = Date.now()
  const gate = limiter.check(clientHashOf(req), now)
  if (!gate.allowed) {
    return Response.json(
      { state: 'rate_limited', message: gate.message },
      {
        status: 429,
        headers: { ...VERIFY_HEADERS, 'retry-after': String(gate.retryAfterSec) },
      },
    )
  }
  const code = (new URL(req.url).searchParams.get('code') ?? '').slice(0, 64)
  const certificate = examCertificatesRepo.getCertificateByCode(code)
  return Response.json(publicVerificationBody(verificationAnswer(certificate)), {
    headers: VERIFY_HEADERS,
  })
})
