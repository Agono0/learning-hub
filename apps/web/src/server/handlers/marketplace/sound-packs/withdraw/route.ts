/**
 * /api/marketplace/sound-packs/withdraw - take a pack off the marketplace (AMB-3803).
 *
 * Nothing leaves a device: an ordinary withdrawal stops further versions and a safety withdrawal
 * disables the pack at the next app start. The listing row is kept either way.
 */
import { z } from 'zod'
import { withdrawAudioPack } from '@learning-hub/db/repos/audio-pack-marketplace'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const schema = z.object({ packId: z.string().min(1).max(128), safety: z.boolean().default(false) })

/** POST /api/marketplace/sound-packs/withdraw */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, schema)
  const listing = withdrawAudioPack(body.packId, body.safety)
  if (!listing) return Response.json({ ok: false, error: 'unknown-pack' }, { status: 404 })
  return Response.json({ ok: true, listing })
})
