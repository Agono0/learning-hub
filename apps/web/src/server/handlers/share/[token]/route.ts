/**
 * GET /api/share/:token — the anonymous read a share link grants (spec 11 PRM-100).
 *
 * Public by design (`PUBLIC_ROUTES`): the link IS the credential, so no cookie is read
 * and no principal is resolved. What comes back is the page id, the link's role and the
 * capability set that role gives this visitor.
 *
 * Unknown, revoked, expired and trashed answer one identical 404, so the answer cannot
 * be used to learn that a page exists (rule 5). The read never touches the page's
 * `updated_at` and never joins a presence channel (rule 6); the only write is the
 * sampled `last_used_at`.
 */
import { decideShareRead } from '@learning-hub/core/permissions'
import { resolveShareLink, touchShareLinkLastUsed } from '@learning-hub/db'
import { withRoute } from '@/lib/api'

const SHARE_HEADERS = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
}

/** The one refusal: same status, body and headers for every token that does not resolve. */
function shareNotFound(): Response {
  return Response.json({ error: 'Not found' }, { status: 404, headers: SHARE_HEADERS })
}

type Context = { params: Promise<{ token: string }> }

export const GET = withRoute(async (_req: Request, ctx: Context) => {
  const { token } = await ctx.params
  if (!token) return shareNotFound()
  const resolved = await resolveShareLink(token)
  if (!resolved) return shareNotFound()
  const decision = decideShareRead({
    linkActive: true,
    pageExists: true,
    pageTrashed: false,
    linkRole: resolved.role,
    // The route reads no session, so a visitor here is anonymous by definition.
    signedIn: false,
  })
  if (!decision.ok) return shareNotFound()
  touchShareLinkLastUsed({ linkId: resolved.linkId, lastUsedAt: resolved.lastUsedAt })
  return Response.json(
    { pageId: resolved.pageId, role: resolved.role, capabilities: decision.capabilities },
    { headers: SHARE_HEADERS },
  )
})
