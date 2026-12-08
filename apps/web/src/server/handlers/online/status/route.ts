/**
 * /api/online/status — whether the community library is open, as this device last saw it.
 *
 * MKT-207: browsing and publishing stop with one clear reason while the marketplace is off,
 * installed items keep working, and a worker that stops answering is not hammered.
 */
import { z } from 'zod'
import { statusAnswer } from '@learning-hub/core/online/status'
import { getDefaultOnlineServer } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { remoteFetch } from '@/server/net'
import {
  cachedStatus,
  forgetStatus,
  marketState,
  recordFailure,
  recordFlag,
} from '@/server/online-status'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const flagSchema = z.object({
  enabled: z.boolean(),
  reason: z.enum(['maintenance', 'incident', 'review']).nullable().default(null),
  changedBy: z.string().max(80).default(''),
  changedAt: z.number().int().default(0),
})

function answer() {
  const state = marketState()
  const cached = cachedStatus()
  const flag = cached?.flag ?? {
    enabled: true,
    reason: null,
    changedBy: '',
    changedAt: 0,
  }
  const status = statusAnswer(flag)
  return {
    ok: true,
    ...status.body,
    httpStatus: status.status,
    reachable: cached !== null && !state.stopAsking,
    fresh: state.fresh,
    stopAsking: state.stopAsking,
    installedItemsWork: state.installedItemsWork,
    describe: state.describe,
    checkedAt: cached?.fetchedAt ?? null,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  // `?refresh=1` asks again now; otherwise a fresh answer is reused for its five minutes.
  if (url.searchParams.get('refresh') === '1' || !marketState().fresh) {
    try {
      const res = await remoteFetch(`${getDefaultOnlineServer()}/api/v1/status`, {
        signal: AbortSignal.timeout(2500),
      })
      if (res.ok) {
        const parsed = flagSchema.safeParse(await res.json())
        if (parsed.success) recordFlag(parsed.data)
      } else {
        recordFailure()
      }
    } catch {
      // An unreachable worker is not a kill switch: the flag stays as it was and the failures
      // count is what stops this device from asking again for a while.
      recordFailure()
    }
  }
  return Response.json(answer())
})

/** Forget the cached answer, so the next read asks the worker again. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, z.object({ action: z.enum(['recheck']).default('recheck') }))
  void body
  forgetStatus()
  return Response.json({ ok: true, forgot: true })
})
