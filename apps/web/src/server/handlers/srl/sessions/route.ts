/**
 * /api/srl/sessions (spec 46.01 MTC-107): saved self-regulated learning sessions and the maturity trend.
 *
 * GET   the owner's last sessions (`?limit=`, default 30, max 200), newest first, plus the maturity
 *       trend over them. Nothing here reads who is asking from the query or body.
 * POST  { forethoughtScore, volitionalScore, attributionScore, selfEvaluationScore, accurateAttribution,
 *       challengeId? }, scores 0..1. The index, tier and goal attainment are derived on the server and a
 *       client value for them is ignored. 201 with the stored session and the updated trend.
 *
 * Both methods call requirePrincipal first; the owner is the verified session's actor id. No credential
 * is 401 and a session that is not the owner's is 403.
 */
import { z } from 'zod'
import { deriveSrlSession, srlSessionInputSchema, srlTrend } from '@learning-hub/core'
import { srlSessionsRepo } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** Held by the owner's session (`*`); a scoped API key holds it only if its scopes name it. */
const SRL_CAPABILITY = 'srl.sessions'

const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(srlSessionsRepo.SRL_SESSIONS_MAX_LIST).default(30),
})

type Row = ReturnType<typeof srlSessionsRepo.listSrlSessions>[number]

function view(row: Row) {
  return {
    id: row.id,
    challengeId: row.challengeId,
    forethoughtScore: row.forethoughtScore,
    volitionalScore: row.volitionalScore,
    attributionScore: row.attributionScore,
    selfEvaluationScore: row.selfEvaluationScore,
    accurateAttribution: row.accurateAttribution,
    maturityIndex: row.maturityIndex,
    tier: row.tier,
    goalAttainment: row.goalAttainment,
    createdAt: row.createdAt,
  }
}

function trendFor(ownerId: string, limit: number) {
  const series = srlSessionsRepo.srlIndexSeries(ownerId, { limit })
  return srlTrend(series.map((p) => p.maturityIndex))
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: SRL_CAPABILITY })
  const { limit } = readQuery(req, querySchema)
  const rows = srlSessionsRepo.listSrlSessions(principal.actorId, { limit })
  return Response.json(
    { ok: true, sessions: rows.map(view), trend: trendFor(principal.actorId, limit) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: SRL_CAPABILITY })
  const input = await readJson(req, srlSessionInputSchema)
  const derived = deriveSrlSession(input)
  const row = srlSessionsRepo.recordSrlSession({
    ownerId: principal.actorId,
    challengeId: input.challengeId ?? null,
    forethoughtScore: input.forethoughtScore,
    volitionalScore: input.volitionalScore,
    attributionScore: input.attributionScore,
    selfEvaluationScore: input.selfEvaluationScore,
    accurateAttribution: input.accurateAttribution,
    maturityIndex: derived.maturityIndex,
    tier: derived.tier,
    goalAttainment: derived.goalAttainment,
  })
  return Response.json(
    { ok: true, session: view(row), trend: trendFor(principal.actorId, 30) },
    { status: 201, headers: noStore },
  )
})
