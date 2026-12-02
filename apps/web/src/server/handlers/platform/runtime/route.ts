import { withRoute } from '@/lib/api'
import { loadPlatformRuntime } from '@/server/platform-runtime'

export const runtime = 'nodejs'

export const GET = withRoute(async () => {
  const { base, runtime, manifest } = await loadPlatformRuntime()
  return Response.json({ ok: true, base, runtime, manifest })
})
