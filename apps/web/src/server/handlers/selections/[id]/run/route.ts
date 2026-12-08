/**
 * /api/selections/:id/run — open a saved selection (spec 10.111 FDK-001.1, .3, .4).
 *
 * Membership is recomputed now, through the same `runStudySession` the builder's preview uses, so
 * the session a selection opens is CSM-001's session and a stored row can never disagree with the
 * cards that exist. A selection that matches nothing answers `matched: 0` with no start link, so an
 * empty session is never opened.
 *
 * Access: requirePrincipal is the first call.
 */
import { getSavedSelection } from '@learning-hub/db/repos/saved-selections'
import { runStudySession } from '@learning-hub/db/repos/study-session'
import { db } from '@/lib/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { filterFromParams } from '@/server/handlers/study-session/preview/route'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = Number(new URL(req.url).pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'bad selection id')
  const selection = getSavedSelection(id)
  if (!selection) throw new ApiError(404, 'selection not found')
  const run = await runStudySession(filterFromParams(new URLSearchParams(selection.query)), {
    db,
    contentScope: writeScope(principal),
  })
  if (!run.ok) throw new ApiError(run.status, run.error)
  const value = run.value as { matched?: number; startHref?: string | null }
  const matched = value.matched ?? 0
  return Response.json({
    ...value,
    ok: true,
    matched,
    // A selection that matches nothing opens nothing: no start link, so an empty session is impossible.
    startHref: matched > 0 ? (value.startHref ?? null) : null,
    selection,
  })
})
