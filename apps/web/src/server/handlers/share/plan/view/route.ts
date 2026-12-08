/**
 * GET /api/share/plan/view?token= — what a share link opens (PLN-230 to PLN-235).
 *
 * Public by design: the token in the address is the whole credential, and a signed-out reader sees
 * the same payload a signed-in one does for a link share. Signing in only matters for an invite
 * share, where the reader's own handle decides: the owner answers with the install's handle, and a
 * member answers with the handle of their seat in the workspace that owns the share, which is the
 * seat acceptance created (#2832). Every refusal is the same 404, so a dead token, a withdrawn share
 * and a stranger on an invite share cannot be told apart (PLN-234 rule 2).
 *
 * The response carries the payload the core built by naming each field that may go out, and says
 * `readOnly` in as many words, because a viewer editing is a read-only state and not an error
 * (PLN-230 rule 6). Both the answer and the refusal carry `SHARE_HEADERS` (`@/server/share-headers`):
 * a public read a cache may keep would let a withdrawn link keep showing the plan.
 */
import { z } from 'zod'
import { readQuery, withRoute } from '@/lib/api'
import { readSharedPlan } from '@learning-hub/db/repos/plan-shares'
import { SHARE_HEADERS, shareNotFound } from '@/server/share-headers'
import { viewerHandle } from '@/server/share-viewer-handle'

export const access = { public: true, scope: 'possession' } as const

const querySchema = z.object({
  token: z.string().min(1).max(200),
  /** The reader's own calendar day, so "days remaining" counts from their date, not the server's. */
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  const { token, today } = readQuery(req, querySchema)
  const signedInHandle = viewerHandle(req, token)
  const day = today ?? new Date().toISOString().slice(0, 10)
  const result = readSharedPlan({ token, signedInHandle, today: day })
  // The refusal carries the same headers as the answer: a 404 a cache may keep is a share the owner
  // withdrew and a browser still answers from yesterday.
  if (!result.found) return shareNotFound()
  return Response.json({ payload: result.payload, readOnly: true }, { headers: SHARE_HEADERS })
})
