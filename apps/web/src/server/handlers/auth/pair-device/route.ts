/**
 * POST /api/auth/pair-device (lane L5): the signed-in owner asks for a one-time secret to sign in
 * another browser or device. The new device redeems it at /api/auth/pair and gets a session for
 * the SAME owner actor; it can never create or change an owner. An API key cannot issue one, and
 * a cross-site request is refused.
 */
import { issueDevicePairing } from '@learning-hub/db/repos/owner-auth'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor' } as const

export const POST = withRoute(async (req: Request) => {
  // The secret this mints binds a new device to the account, so it is a session and nothing else.
  // The refusal used to say only "Not allowed"; it now says what happened.
  requireSessionOnly(req, {
    message: 'Pairing a device is not a key action. Use a signed-in session.',
  })
  const issued = issueDevicePairing({ issuedVia: 'native_setup' })
  return Response.json({ secret: issued.secret, expiresAt: issued.expiresAt }, { status: 201 })
})
