/**
 * /api/marketplace/sound-packs/updates - which installed packs may update now (AMB-3800).
 *
 * The device sends what it has installed (the install records live on the device), the trigger
 * that asked and whether a session is running. The answer is one row per pack: the update
 * decision with the rule that made it, and what the pack's withdrawal state lets it do. A
 * trigger that is not app start or marketplace open gets no update, because there is no timer.
 */
import { z } from 'zod'
import { listAudioPackListings } from '@learning-hub/db/repos/audio-pack-marketplace'
import { updateRows } from '@learning-hub/core/audio/marketplace/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const schema = z.object({
  trigger: z.string().min(1).max(40),
  sessionRunning: z.boolean(),
  appStartedSinceWithdrawal: z.boolean().default(false),
  installed: z
    .array(
      z.object({
        packId: z.string().min(1).max(128),
        installedVersion: z.number().int().min(1),
        heldVersion: z.number().int().min(1).optional(),
        pinnedVersion: z.number().int().min(1).nullable().default(null),
      }),
    )
    .max(200),
})

/** POST /api/marketplace/sound-packs/updates */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, schema)
  const listings = listAudioPackListings().map((l) => ({
    packId: l.packId,
    state: l.state as 'available' | 'withdrawn' | 'withdrawn_safety',
    currentVersion: l.currentVersion,
  }))
  const rows = updateRows({
    installed: body.installed,
    listings,
    trigger: body.trigger,
    sessionRunning: body.sessionRunning,
    appStartedSinceWithdrawal: body.appStartedSinceWithdrawal,
  })
  return Response.json({ ok: true, rows })
})
