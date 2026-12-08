/**
 * /api/one-time — create a one time secret (spec 27.55 and 27.99, ENC-541).
 *
 * POST takes the ciphertext the caller already encrypted, with the read limit and the expiry the
 * creator chose, and answers with the header the creator's screen shows. The item key never reaches
 * this route: the caller keeps it and builds the link fragment itself, so nothing here can log it.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { createOneTimeSecret } from '@learning-hub/db/repos/one-time-secrets'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const createSchema = z
  .object({
    /** The content, already encrypted with the item key that stays in the link fragment. */
    ciphertext: z.string().min(1).max(20_000),
    readLimit: z.union([z.literal(1), z.literal(3), z.literal('unlimited')]).optional(),
    expiry: z.enum(['one_hour', 'one_day', 'seven_days']).optional(),
    title: z.string().trim().max(200).nullable().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, createSchema)
  try {
    const { row, header } = createOneTimeSecret({
      ownerId: principal.actorId,
      ciphertext: body.ciphertext,
      readLimit: body.readLimit,
      expiry: body.expiry,
      title: body.title ?? null,
    })
    return Response.json({
      ok: true,
      secret: {
        id: row.id,
        readLimit: header.readLimit,
        expiresAt: header.expiresAt,
        title: row.title,
      },
    })
  } catch (err) {
    if (err instanceof RangeError) throw new ApiError(422, 'Refused', undefined, err.message)
    throw err
  }
})
