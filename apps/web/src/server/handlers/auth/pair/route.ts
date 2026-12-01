/**
 * /api/auth/pair (lane L5): the only way a browser becomes the owner's browser.
 *
 * GET  -> `{ ownerInitialized }`, so the page knows whether to show the pairing box. Nothing else.
 * POST -> `{ secret, deviceLabel? }`: present the one-time pairing secret that an explicit local
 *         action issued (CLI `auth init`, or the native set-up step). On success the response sets
 *         the session cookie. Refused for good once an owner exists, locked out globally after
 *         repeated failures, same-origin only. There is no first-visitor path: with no secret
 *         there is nothing to redeem.
 */
import { z } from 'zod'
import { getOwnerActorId, redeemPairing } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isSameOriginWrite, sessionCookie } from '@/lib/auth'

const bodySchema = z.object({
  secret: z.string().trim().min(10).max(200),
  deviceLabel: z.string().trim().max(120).default(''),
})

export const GET = withRoute(
  async () => {
    return Response.json({ ownerInitialized: getOwnerActorId() !== null })
  },
  { access: 'public' },
)

export const POST = withRoute(
  async (req: Request) => {
    if (
      !isSameOriginWrite({
        method: 'POST',
        host: req.headers.get('host'),
        origin: req.headers.get('origin'),
        secFetchSite: req.headers.get('sec-fetch-site'),
      })
    ) {
      throw new ApiError(403, 'Cross-site request refused', undefined, 'cross_site_write')
    }
    const body = await readJson(req, bodySchema)
    const result = redeemPairing({
      secret: body.secret,
      kind: 'browser',
      deviceLabel: body.deviceLabel || 'Browser',
    })
    if (!result.ok) {
      const status =
        result.refusal === 'locked' ? 429 : result.refusal === 'owner_exists' ? 409 : 400
      // One message for every wrong-secret case: the reason would help a guesser.
      const message =
        result.refusal === 'locked'
          ? 'Too many attempts. Try again later.'
          : result.refusal === 'owner_exists'
            ? 'This install already has an owner.'
            : 'That pairing code did not work.'
      const res = Response.json({ error: message, code: `pair_${result.refusal}` }, { status })
      if (result.retryAfterSeconds) res.headers.set('retry-after', String(result.retryAfterSeconds))
      return res
    }
    const res = Response.json({ ok: true, actorId: result.actorId }, { status: 201 })
    res.headers.append('set-cookie', sessionCookie(req, result.token, result.expiresAt))
    return res
  },
  { access: 'public' },
)
