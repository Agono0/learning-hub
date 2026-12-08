/**
 * /api/platform/digest — the weekly digest, as the app sees it (unit C6, spec PLAT-1772).
 *
 * GET  answers what the next run will do: the window it covers, the week's numbers, the summary and
 *      push body it would send, which webhook subscribers it reaches and which it skips, what a
 *      failure costs, and what the ledger says about previous runs.
 * POST runs it now. One attempt per subscriber, plus a retry pass for anything the policy says is
 *      due; the attempts are recorded, so `/diagnostics` can show a failure with its verdict.
 *
 * The digest is a server-side job (`apps/server/src/digest.ts`) scheduled from outside the app. This
 * route is the app's view of it and its manual trigger, not a second scheduler: nothing here runs on
 * a timer.
 */
import { z } from 'zod'
import { checkBodySize, errorEnvelope } from '@learning-hub/core/platform-server/http'
import { mapError } from '@learning-hub/core/platform-server/http'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { digestStatus, recentDigestNotifications, runDigest } from '@/server/platform/digest-run'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const runSchema = z
  .object({
    /** When true, only the retries the ledger says are due are attempted. */
    retryOnly: z.boolean().optional().default(false),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  // Owner-only, not member: this describes the whole process rather than one workspace,
  // so a member session has no business reading it.
  requirePrincipal(req, { capability: 'settings.workspace' })
  const status = await digestStatus(process.env)
  return Response.json({ ok: true, ...status, notifications: recentDigestNotifications(5) })
})

export const POST = withRoute(async (req: Request) => {
  // Owner-only, not member: this describes the whole process rather than one workspace,
  // so a member session has no business reading it.
  requirePrincipal(req, { capability: 'settings.workspace' })
  // The same body limit the server enforces, decided by the same rule module rather than a second
  // constant: a body over it is refused before it is read.
  const size = checkBodySize(req.headers.get('content-length'))
  if (!size.ok) {
    return Response.json(errorEnvelope(size.message ?? 'Request body too large'), {
      status: size.status ?? 413,
    })
  }
  let retryOnly = false
  try {
    const body = await readJson(req, runSchema)
    retryOnly = body.retryOnly
  } catch (error) {
    // An empty body is the common case (the button sends none), so only a body that was present and
    // wrong is refused.
    const declared = Number(req.headers.get('content-length') ?? '0')
    if (declared > 0) {
      const mapped = mapError(error)
      return Response.json(errorEnvelope(mapped.message), { status: mapped.status })
    }
  }
  const result = await runDigest(process.env, { retryOnly })
  return Response.json({ ok: true, ...result })
})
