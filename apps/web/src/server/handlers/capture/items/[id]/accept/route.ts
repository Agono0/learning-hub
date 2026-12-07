/**
 * POST /api/capture/items/[id]/accept — accept a capture into a note or a card (the deck is always chosen by the caller).
 * 200 with { item }; 404 for an unknown capture; the other statuses are in repos/capture-inbox.ts.
 */
import { z } from 'zod'
import { acceptCapture } from '@learning-hub/db/repos/capture-inbox'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'
import { requireInstallRowSessionOnly } from '@/server/install-scope'

type Ctx = { params: Promise<{ id: string }> }

const today = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()

const bodySchema = z.discriminatedUnion('destination', [
  z.object({ destination: z.literal('note'), title: z.string().max(200).optional(), today }),
  z.object({
    destination: z.literal('card'),
    deckId: z.number().int().positive(),
    front: z.string().max(4000),
    back: z.string().max(4000),
    today,
  }),
])

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  // The capture inbox is the install's own - `quick_captures` has no workspace column - so a key
  // that carries a pin names a workspace that cannot own the row it is accepting.
  requireInstallRowSessionOnly(principal, 'capture')
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id <= 0)
    return Response.json({ error: 'Invalid id' }, { status: 400 })
  const body = await readJson(req, bodySchema)
  if (body.destination === 'card') requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const { today, ...input } = body
  const result = acceptCapture(id, input, { today })
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ item: result.item })
})
