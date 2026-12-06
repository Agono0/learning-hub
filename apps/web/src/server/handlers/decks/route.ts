/**
 * /api/decks — list decks (with card + due counts) and create decks.
 *
 * The read needs `content.read` and the create needs `content.create`, so an API key is bounded by
 * the scopes it was minted with: a `deck:read` key reads and cannot create, and a key minted for
 * automations only does not reach decks at all. A session is unchanged: the owner's session holds
 * `*`, and a member is refused here as before (this route has no per-workspace seat to check).
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { getDeckSummaries } from '@learning-hub/db/repos/stats'
import { decks } from '@learning-hub/db/schema/01-content'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const createDeckSchema = z.object({
  name: z.string().trim().min(1, 'name required'),
  description: z.string().optional(),
  emoji: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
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
  requirePrincipal(req, { capability: 'content.create' })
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
