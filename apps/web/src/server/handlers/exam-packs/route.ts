/**
 * Offline exam packs (spec 24/07 ARE-086, ARE-088 to ARE-090).
 *
 * GET  /api/exam-packs - every pack on this device, oldest first, with its
 *      real state, its size and a stale flag when the profile moved past the
 *      pack's version (ARE-090 rule 2). The on-open sweep runs here: expired
 *      packs that never started delete with a log line, not a prompt
 *      (ARE-088 rule 2).
 * POST /api/exam-packs - download a pack: assemble a paper for the profile
 *      and seal it, answer key included, for the offline run. A profile that
 *      disallows offline runs refuses with the named reason (ARE-089 rule 4).
 *
 * Both ask `study.state`, which no scope grants on purpose
 * (packages/core/src/publicapi/scopes.ts:75-78): a pack carries the answer key, so no
 * API key reaches these rows at all.
 */
import { z } from 'zod'
import * as examPacksRepo from '@learning-hub/db/repos/exam-packs'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { buildPaper } from '@learning-hub/core/exam-profiles'
import { offlineRefusalReason, packExpiresAtMs } from '@learning-hub/core/exam-packs'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examWorkspace } from '../exam-profiles/_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const downloadPackSchema = z.object({
  profileId: z.number().int().positive(),
  deckIds: z.array(z.number().int().positive()).min(1).max(20),
  seed: z.number().int().min(0).max(2_147_483_647).optional(),
  smallPool: z.enum(['scale', 'refuse']).optional(),
  /** Device clock reading at download, epoch ms; the skew is stored (ARE-089 rule 1). */
  deviceNowMs: z.number().int().nonnegative().optional(),
})

/** GET /api/exam-packs. */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'study.state' }))
  const swept = examPacksRepo.sweepExpiredExamPacks({ workspaceId })
  if (swept.length > 0) {
    // A log line, not a prompt (ARE-088 rule 2).
    console.info(
      `[exam-packs] swept ${swept.length} expired unstarted pack(s): ${swept.join(', ')}`,
    )
  }
  const packs = examPacksRepo.listExamPacks({ workspaceId })
  return Response.json({
    packs,
    totalBytes: packs.reduce((acc, p) => acc + p.sizeBytes, 0),
  })
})

/** POST /api/exam-packs { profileId, deckIds, seed?, smallPool?, deviceNowMs? }. */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'study.state' }))
  const body = await readJson(req, downloadPackSchema)
  const profile = examProfilesRepo.getExamProfile(body.profileId, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  if (profile.archivedAt) {
    // A pack of an archived profile keeps running (ARE-090 rule 4); a NEW
    // download of one is refused.
    throw new ApiError(409, 'This profile is archived')
  }
  const refusal = offlineRefusalReason(profile.config)
  if (refusal) {
    return Response.json(
      { error: 'This profile disallows offline runs', reason: refusal },
      { status: 409 },
    )
  }
  const nowMs = Date.now()
  const seed = body.seed ?? Math.floor(Math.random() * 2_147_483_647)
  const pool = examProfilesRepo.examPoolForDecks(body.deckIds, { workspaceId })
  try {
    const paper = buildPaper(profile.config, pool, {
      seed,
      sourceCount: body.deckIds.length,
      smallPool: body.smallPool ?? 'scale',
    })
    const pack = examPacksRepo.createExamPack(
      {
        profileId: profile.id,
        profileVersion: profile.version,
        seed,
        paper,
        configSnapshot: profile.config,
        expiresAtMs: packExpiresAtMs(nowMs),
        clockSkewMs: body.deviceNowMs === undefined ? 0 : nowMs - body.deviceNowMs,
      },
      { workspaceId },
    )
    const { paper: _paper, ...summary } = pack
    return Response.json({ pack: summary }, { status: 201 })
  } catch (err) {
    // A pool that cannot fill the paper is a client-fixable refusal, not a crash.
    const message = err instanceof Error ? err.message : ''
    if (message.startsWith('Assembly failed')) throw new ApiError(409, message)
    throw err
  }
})
