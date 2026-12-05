/**
 * /api/decks — list decks (with card + due counts) and create decks.
 *
 * The read needs `content.read` and the create needs `content.create`, so an API key is bounded by
 * the scopes it was minted with: a `deck:read` key reads and cannot create, and a key minted for
 * automations only does not reach decks at all. A session is unchanged: the owner's session holds
 * `*`, and a member is refused here as before (this route has no per-workspace seat to check).
 *
 * This is the one route that marks itself `keySafe`, and the marker cites written intent rather than
 * this file's own reading of it: docs/product-spec/14-forms-sites-automations/07-public-api-and-keys.md,
 * PAPI-002 (a key belongs to one workspace and one principal, and is bounded by that principal) and
 * PAPI-003 rule 2 (effective permission is the intersection of the key's scopes with the principal's
 * role) and rule 5 (admin-only scopes are not available to keys). That document is intent and not a
 * contract: it says no workspace API key exists yet, and there is no OpenAPI file in the tree.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, decks, getDeckSummaries } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const createDeckSchema = z.object({
  name: z.string().trim().min(1, 'name required'),
  description: z.string().optional(),
  emoji: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read', keySafe: true })
  // Shared stats repo — the headless server serves the same rows from the
  // same query (repos/stats); the aggregate SQL exists exactly once.
  // `offsetMinutes` is the client's `getTimezoneOffset()`, so a deck's goal progress counts the
  // learner's today rather than the server's.
  const offset = Number(new URL(req.url).searchParams.get('offsetMinutes') ?? '0')
  return Response.json({
    decks: getDeckSummaries(Number.isFinite(offset) ? { offsetMinutes: offset } : {}),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.create', keySafe: true })
  const body = await readJson(req, createDeckSchema)
  const name = body.name
  const [existing] = await db.select().from(decks).where(eq(decks.name, name)).limit(1)
  if (existing)
    return Response.json({ error: 'deck name already exists', deck: existing }, { status: 409 })
  const [deck] = await db
    .insert(decks)
    .values({ name, description: body.description ?? null, emoji: body.emoji ?? '📚' })
    .returning()
  return Response.json({ ok: true, deck }, { status: 201 })
})
