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

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.read', 'capture.rules'],
} as const

const postSchema = z.object({
  tag: z.string().max(200),
  matches: z.array(z.union([z.string().max(200), z.number().finite()])).max(100),
})
const patchSchema = z.object({ patternKey: z.string().min(1).max(64), enabled: z.boolean() })
const deleteSchema = z.object({ patternKey: z.string().min(1).max(64) })

const notFound = () => Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })

// Auto-tagging is what rules do, so these handlers take the rules grant rather than a name of their
// own: no capture.auto-tags capability exists in the catalogue, and a name nothing can be granted
// would lock every auto-tag endpoint out. Reusing capture.rules is tighter than no guard at all and
// gives a principal nothing beyond what writing rules already gives it. A dedicated capability is the
// better long-term answer once the catalogue can learn a value and grant it.
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  return Response.json({ patterns: captureAutoTagsRepo.listPatterns() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, postSchema)
  const result = captureAutoTagsRepo.addPattern(body)
  if (!result.ok) return Response.json({ error: result.error, code: result.error }, { status: 400 })
  return Response.json({ ok: true, pattern: result.pattern }, { status: 201 })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, patchSchema)
  if (!captureAutoTagsRepo.setPatternEnabled(body.patternKey, body.enabled)) return notFound()
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, deleteSchema)
  if (!captureAutoTagsRepo.removePattern(body.patternKey)) return notFound()
  return Response.json({ ok: true })
})
