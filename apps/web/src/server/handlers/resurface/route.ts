/**
 * GET /api/resurface?workspaceId=&count=  the day's older notes (spec 05.42 KNW-550).
 *
 * The list is fixed for the day: the first call picks and records, later calls read what was
 * recorded. `count` runs 0 to 10 and 0 turns resurfacing off. The excluded list rides along so
 * settings can undo a "never again" in the same place.
 */
import { resurfaceExclusions, resurfaceForDay } from '@learning-hub/db'
import { RESURFACE_DAILY_MAX, RESURFACE_DAILY_MIN } from '@learning-hub/core/knowledge/resurface'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../pages/route'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const raw = new URL(req.url).searchParams.get('count')
  let count: number | undefined
  if (raw !== null && raw !== '') {
    const value = Number(raw)
    if (!Number.isInteger(value) || value < RESURFACE_DAILY_MIN || value > RESURFACE_DAILY_MAX)
      throw new ApiError(400, `count must be a whole number from 0 to ${RESURFACE_DAILY_MAX}`)
    count = value
  }
  const today = resurfaceForDay(workspaceId, Date.now(), count)
  return Response.json({
    day: today.day,
    picks: today.picks,
    pool: today.pool,
    empty: today.empty,
    excluded: resurfaceExclusions(workspaceId),
  })
})
