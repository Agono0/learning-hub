/**
 * /api/calendar-feeds (CAL-006). The address is checked by the core rules
 * (https or webcal, no private hosts, no credentials) before it is stored, and
 * every response carries only the redacted `urlDisplay`, never the address.
 */
import { z } from 'zod'
import {
  addFeed,
  listFeeds,
  removeFeed,
  restoreFeed,
  setFeedEnabled,
} from '@learning-hub/db/repos/time-prefs'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'calendar.feeds' } as const

const addSchema = z.object({ name: z.string().max(80), url: z.string().max(2000) })
const patchSchema = z.object({ id: z.string().min(1).max(64), enabled: z.boolean() })
const restoreSchema = z.object({ id: z.string().min(1).max(64) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  return Response.json({ ok: true, feeds: listFeeds() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  const body = await readJson(req, addSchema)
  const res = addFeed({ id: crypto.randomUUID(), ...body })
  if (!res.ok) return jsonError(422, res.problem)
  return Response.json({ ok: true, feeds: listFeeds() })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  const body = await readJson(req, patchSchema)
  return Response.json({ ok: setFeedEnabled(body.id, body.enabled), feeds: listFeeds() })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  const id = new URL(req.url).searchParams.get('id')
  if (!id) throw new ApiError(400, 'id is required')
  return Response.json({ ok: removeFeed(id), feeds: listFeeds() })
})

/** Clears the tombstone DELETE sets, so a removed feed comes back with its url. */
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  const body = await readJson(req, restoreSchema)
  const restored = restoreFeed(body.id)
  return Response.json({ ok: restored, feeds: listFeeds() }, { status: restored ? 200 : 404 })
})
