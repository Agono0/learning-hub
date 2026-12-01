/**
 * /api/calendar-feeds (CAL-006). The address is checked by the core rules
 * (https or webcal, no private hosts, no credentials) before it is stored, and
 * every response carries only the redacted `urlDisplay`, never the address.
 */
import { z } from 'zod'
import { addFeed, listFeedEvents, listFeeds, removeFeed, setFeedEnabled } from '@learning-hub/db'
import { feedColor, storedFeedLayerItem } from '@learning-hub/core'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'

const addSchema = z.object({ name: z.string().max(80), url: z.string().max(2000) })
const patchSchema = z.object({ id: z.string().min(1).max(64), enabled: z.boolean() })

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/**
 * GET /api/calendar-feeds — the feed list, and with `?from=&to=` the read-only planner layer
 * items that touch that window. The items carry a title and a time and nothing else: feed
 * details never reach a shared page (CAL-021).
 */
export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  if (from === null && to === null) return Response.json({ ok: true, feeds: listFeeds() })
  if (!from || !to || !DAY_KEY.test(from) || !DAY_KEY.test(to) || from > to) {
    throw new ApiError(400, 'from and to must be YYYY-MM-DD, from not after to')
  }
  const events = listFeedEvents(`${from}T00:00:00.000Z`, `${to}T23:59:59.999Z`).map((e) =>
    storedFeedLayerItem({ id: e.feedId, color: feedColor(e.feedId) }, e),
  )
  return Response.json({ ok: true, feeds: listFeeds(), events })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, addSchema)
  const res = addFeed({ id: crypto.randomUUID(), ...body })
  if (!res.ok) return jsonError(422, res.problem)
  return Response.json({ ok: true, feeds: listFeeds() })
})

export const PATCH = withRoute(async (req: Request) => {
  const body = await readJson(req, patchSchema)
  return Response.json({ ok: setFeedEnabled(body.id, body.enabled), feeds: listFeeds() })
})

export const DELETE = withRoute(async (req: Request) => {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) throw new ApiError(400, 'id is required')
  return Response.json({ ok: removeFeed(id), feeds: listFeeds() })
})
