/**
 * GET /api/verify/certificate?code=... (LMS-133, LMS-233). PUBLIC: no account, no session. A
 * visitor holding a code sees whether it is real, its state, the course title and the dates, and
 * the holder's name only when the holder chose to show it. Nothing else leaves: the body is built
 * by `publicVerifyBody`, field by field. A mistyped, partial or unknown code answers the same
 * short not-found body, with no suggestions. Lookups are limited per address (a salted daily hash,
 * no raw address kept) and overall, and the limit is stated when it is hit. Every answer is
 * `no-store`, `noindex` and `no-referrer`. There is no write and no actor on this route.
 */
import { VERIFY_HEADERS, createVerifyLimiter, publicVerifyBody } from '@learning-hub/core/courses'
import { checkCode } from '@learning-hub/db/repos/certificate-lifecycle'
import { withRoute } from '@/lib/api'
import { clientHashOf } from '../../forms/guard'

export const access = { public: true, scope: 'public' } as const

const limiter = createVerifyLimiter()
const DISCLAIMER =
  'A valid code shows the course was completed under the stated rule. It is not proof of identity.'

export const GET = withRoute(async (req: Request) => {
  const now = Date.now()
  const gate = limiter.check(clientHashOf(req), now)
  if (!gate.allowed) {
    return Response.json(
      { ok: false, error: 'rate_limited', message: gate.message },
      {
        status: 429,
        headers: { ...VERIFY_HEADERS, 'retry-after': String(gate.retryAfterSec) },
      },
    )
  }
  const code = (new URL(req.url).searchParams.get('code') ?? '').slice(0, 64)
  const check = publicVerifyBody(checkCode(code, now))
  return Response.json(
    { ok: true, check, ...(check.found ? { disclaimer: DISCLAIMER } : {}) },
    { headers: VERIFY_HEADERS },
  )
})
