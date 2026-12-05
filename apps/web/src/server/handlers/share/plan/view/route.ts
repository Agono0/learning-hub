/**
 * GET /api/share/plan/view?token= — what a share link opens (PLN-230 to PLN-235).
 *
 * Public by design: the token in the address is the whole credential, and a signed-out reader sees
 * the same payload a signed-in one does for a link share. Signing in only matters for an invite
 * share, where the owner's own handle decides: this install has one handle, so a member session or
 * a key is not the owner and reads as a signed-out viewer (#3478). Every refusal is the same 404,
 * so a dead token, a withdrawn share and a stranger on an invite share cannot be told apart
 * (PLN-234 rule 2).
 *
 * The response carries the payload the core built by naming each field that may go out, and says
 * `readOnly` in as many words, because a viewer editing is a read-only state and not an error
 * (PLN-230 rule 6).
 */
import { z } from 'zod'
import { jsonError, readQuery, withRoute } from '@/lib/api'
import { ownerHandleIfOwner, resolvePrincipal } from '@/lib/auth'
import { readSharedPlan } from '@learning-hub/db/repos/plan-shares'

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
  const resolved = resolvePrincipal(req)
  const signedInHandle = resolved.ok ? ownerHandleIfOwner(resolved.principal) : null
  const day = today ?? new Date().toISOString().slice(0, 10)
  const result = readSharedPlan({ token, signedInHandle, today: day })
  if (!result.found) return jsonError(404, 'This link is not available', undefined, 'not_found')
  return Response.json({ payload: result.payload, readOnly: true })
})
