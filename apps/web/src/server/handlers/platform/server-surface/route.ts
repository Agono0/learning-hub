/**
 * /api/platform/server-surface — the headless server described from inside the app (unit C6).
 *
 * `/diagnostics` reads this: the resolved bind and its warnings, the guard's verdict ladder probed
 * with this build's configuration, the system routes and their auth tiers, the route manifest and its
 * duplicate keys, the area split, whether `apps/server/src/routes.ts` is still a pure re-export, and
 * the managed-device policy the app would apply.
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { serverSurface } from '@/server/platform/server-surface'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

export const GET = withRoute(async (req: Request) => {
  // Owner-only, not member: this describes the whole process rather than one workspace,
  // so a member session has no business reading it.
  requirePrincipal(req, { capability: 'settings.workspace' })
  return Response.json({ ok: true, ...(await serverSurface(process.env)) })
})
