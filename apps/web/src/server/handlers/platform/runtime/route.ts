/**
 * GET /api/platform/runtime: the headless server's own description of itself (bind address,
 * allowed hosts and origins, guard settings, route manifest) for Settings > Platform runtime.
 * That is operator configuration, not public data, so it needs a principal like the rest of
 * Settings. The only consumer is PlatformRuntimePanel, which runs in a signed-in session.
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { loadPlatformRuntime } from '@/server/platform-runtime'

export const runtime = 'nodejs'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { base, runtime, manifest } = await loadPlatformRuntime()
  return Response.json({ ok: true, base, runtime, manifest })
})
