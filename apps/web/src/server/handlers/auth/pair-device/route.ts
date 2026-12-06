/**
 * POST /api/auth/pair-device (lane L5): the signed-in owner asks for a one-time secret to sign in
 * another browser or device. The new device redeems it at /api/auth/pair and gets a session for
 * the SAME owner actor; it can never create or change an owner. An API key cannot issue one, and
 * a cross-site request is refused.
 */
import { issueDevicePairing } from '@learning-hub/db/repos/owner-auth'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  if (principal.via === 'api_key') {
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  }
  const issued = issueDevicePairing({ issuedVia: 'native_setup' })
  return Response.json({ secret: issued.secret, expiresAt: issued.expiresAt }, { status: 201 })
})
