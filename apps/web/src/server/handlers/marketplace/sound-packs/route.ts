/**
 * /api/marketplace/sound-packs - the sound and scene pack side of the marketplace (AUDIO-1,
 * spec 08 file 35 and the pack update rules).
 *
 * GET   every listing with its version, licence and withdrawal state.
 * POST  a submission: the manifest, the declaration and the harness measurements. It is reviewed
 *       with every pack rule and stored only when it passes. A refusal is 422 with the standard
 *       error envelope, and `detail` carries each refusal as a catalog key plus parameters, so the screen can name every failed check at
 *       once (AMB-3301 rule 7). A new version of a pack already listed is also judged against the
 *       version it replaces (AMB-3802).
 *
 * The route receives the manifest and measurements only. Audio bytes stay on the publisher's
 * device (AMB-3304: a pack is data served locally).
 */
import { z } from 'zod'
import {
  listAudioPackListings,
  publishAudioPack,
} from '@learning-hub/db/repos/audio-pack-marketplace'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const layerSchema = z.object({
  file: z.string().min(1).max(256),
  loopStart: z.number().min(0).optional(),
  loopEnd: z.number().min(0).optional(),
  loudnessLufs: z.number().optional(),
})

const declarationSchema = z.object({
  kind: z.enum(['sound', 'scene']),
  layers: z.array(layerSchema).max(64).optional(),
  assets: z.array(z.string().max(256)).max(256).optional(),
  stillFrame: z.string().max(256).optional(),
  movingLayerCount: z.number().int().min(0).optional(),
  frameBudgetMs: z.number().min(0).optional(),
  timeOfDayVariants: z.boolean().optional(),
  dependencies: z.array(z.string().max(128)).max(64).optional(),
})

const layerCheckSchema = z.object({
  sampleRate: z.number(),
  channels: z.union([z.literal(1), z.literal(2)]),
  clipping: z.boolean(),
  loopClick: z.boolean(),
  loopGap: z.boolean(),
  loudnessLufs: z.number(),
  referenceRangeLufs: z.tuple([z.number(), z.number()]),
  transientDb: z.number(),
  hasMetadata: z.boolean(),
})

const sceneCheckSchema = z.object({
  movingLayers: z.number().int().min(0),
  fps: z.number().min(0),
  usesFlashOrStrobe: z.boolean(),
  stillFrameChosen: z.boolean(),
  brightestContrast: z.number(),
  darkestContrast: z.number(),
  animatesWithActivity: z.boolean(),
  sizeMb: z.number().min(0),
  frameBudgetMissesInReview: z.number().int().min(0),
})

const submissionSchema = z.object({
  manifest: z.unknown(),
  declaration: declarationSchema,
  layerChecks: z.array(layerCheckSchema).max(64).optional(),
  sceneCheck: sceneCheckSchema.optional(),
  peakDb: z.number(),
  maxTransientDb: z.number(),
  listingText: z.string().max(2000).optional(),
})

/** GET /api/marketplace/sound-packs */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, listings: listAudioPackListings() })
})

/** POST /api/marketplace/sound-packs */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, submissionSchema)
  // The listing records who published it, so the withdrawal has something to check (#7420).
  const result = publishAudioPack(body, { workspaceId: principal.workspaceId ?? 'local' })
  if (!result.ok) {
    return Response.json(
      {
        error: 'pack-refused',
        detail: { refusals: result.refusals, changeRefusals: result.changeRefusals },
      },
      { status: 422 },
    )
  }
  return Response.json({
    ok: true,
    listing: result.listing,
    version: result.version,
    changeNote: result.changeNote,
  })
})
