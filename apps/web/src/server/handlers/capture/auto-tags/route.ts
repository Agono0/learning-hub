/**
 * /api/capture/auto-tags (spec 17.25, RLS-003; migrations 327 and 328).
 *
 * GET    -> { patterns }: this user's patterns in creation order.
 * POST   { tag, matches } -> 201 { ok, pattern }. `matches` is a list of strings or numbers. 400
 *        with the core's error code when the pattern is refused.
 * PATCH  { patternKey, enabled } -> pause or resume one pattern; 404 for an unknown key.
 * DELETE { patternKey } -> remove a pattern (tombstone). Tags it already added stay on items.
 *
 * Patterns are per user (the database is the user's own). No model service is called.
 */
import { z } from 'zod'
import * as captureAutoTagsRepo from '@learning-hub/db/repos/capture-auto-tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const postSchema = z.object({
  tag: z.string().max(200),
  matches: z.array(z.union([z.string().max(200), z.number().finite()])).max(100),
})
const patchSchema = z.object({ patternKey: z.string().min(1).max(64), enabled: z.boolean() })
const deleteSchema = z.object({ patternKey: z.string().min(1).max(64) })

const notFound = () => Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ patterns: captureAutoTagsRepo.listPatterns() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, postSchema)
  const result = captureAutoTagsRepo.addPattern(body)
  if (!result.ok) return Response.json({ error: result.error, code: result.error }, { status: 400 })
  return Response.json({ ok: true, pattern: result.pattern }, { status: 201 })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  if (!captureAutoTagsRepo.setPatternEnabled(body.patternKey, body.enabled)) return notFound()
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, deleteSchema)
  if (!captureAutoTagsRepo.removePattern(body.patternKey)) return notFound()
  return Response.json({ ok: true })
})
