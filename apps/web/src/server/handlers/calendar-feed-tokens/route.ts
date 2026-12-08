/**
 * /api/calendar-feed-tokens — the addresses a calendar app can subscribe to.
 *
 * GET lists them: label, scopes, when a calendar app last read one, whether it was revoked. Never
 * the address itself, because only its sha256 is stored.
 * POST makes one and answers with the address for that single response. An owner who loses it
 * rotates instead of recovering it.
 *
 * Access: requirePrincipal is the first call on both methods.
 */
import { z } from 'zod'
import { FEED_SCOPES, feedAddress, newFeedToken } from '@learning-hub/core/calendar-feed'
import { createFeedToken, listFeedTokens } from '@learning-hub/db/repos/calendar-feed-tokens'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const createSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    scopes: z.array(z.enum(FEED_SCOPES)).max(FEED_SCOPES.length).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, feeds: listFeedTokens() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createSchema)
  const token = newFeedToken()
  const feed = createFeedToken({ label: body.label, scopes: body.scopes, token })
  return Response.json({ ok: true, feed, address: feedAddress(token), feeds: listFeedTokens() })
})
