/**
 * GET /api/auth/seat — which seat this session holds (#7701).
 *
 * The settings page has to know the seat before it mounts a panel. Six of its panels call endpoints
 * that admit no member session, and gating them on the first refusal is the alternative that does not
 * work: the page would always make one forbidden call, and a member would wait a round trip to be
 * told they are not allowed before anything rendered. This is the permitted read that replaces it -
 * any authenticated caller may ask, and the answer is the one bit the page needs.
 *
 * It answers the seat and nothing else. No actor id, no workspace, no capability list: it is not a
 * profile endpoint and it cannot be used to enumerate anything.
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor' } as const

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the whole point: a member session is refused by default (`requirePrincipal`),
  // and this is the one read it is allowed to make so that it can be told what it may not do.
  const principal = requirePrincipal(req, { allowMember: true })
  return Response.json({ seat: principal.isOwner ? 'owner' : 'member' })
})
