/**
 * /api/auth/setup (lane L5): "set up this device" for the native app, where the handlers run
 * inside the user's own webview and there is no network between the page and the database.
 *
 * Only a request the hub worker marked as in-process may call it (see lib/in-process-mark): a
 * network client cannot produce one, so on the web server this always answers 403. The person
 * chooses, in the app, between a fresh owner and adopting the actor id their existing data uses
 * (`adoptActorId`); nothing is adopted unless they say so.
 */
import { z } from 'zod'
import {
  PRE_AUTH_ACTOR_ID,
  getOwnerActorId,
  hasExistingData,
  issuePairing,
  redeemPairing,
} from '@learning-hub/db/repos/owner-auth'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { isInProcess } from '@/lib/in-process-mark'

export const access = { public: true, scope: 'public' } as const

const bodySchema = z.object({
  adoptActorId: z.string().trim().min(1).max(200).nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  if (!isInProcess(req)) throw new ApiError(403, 'Not available here', undefined, 'in_process_only')
  return Response.json({
    ownerInitialized: getOwnerActorId() !== null,
    hasExistingData: hasExistingData(),
    preAuthActorId: PRE_AUTH_ACTOR_ID,
  })
})

export const POST = withRoute(async (req: Request) => {
  if (!isInProcess(req)) throw new ApiError(403, 'Not available here', undefined, 'in_process_only')
  if (getOwnerActorId() !== null) throw new ApiError(409, 'This device already has an owner')
  const body = await readJson(req, bodySchema)
  const issued = issuePairing({
    owner: body.adoptActorId ? { mode: 'adopt', actorId: body.adoptActorId } : { mode: 'fresh' },
    issuedVia: 'native_setup',
  })
  const result = redeemPairing({
    secret: issued.secret,
    kind: 'mobile',
    deviceLabel: 'This device',
  })
  if (!result.ok) throw new ApiError(500, 'Setup failed')
  return Response.json({ ok: true, actorId: result.actorId }, { status: 201 })
})
