/**
 * /api/srl/sessions (spec 46.01 MTC-107): the self-regulated learning studio's sessions, persisted.
 *
 * GET                     the owner's recent sessions, newest first; `?limit=` caps (1..50)
 * GET ?id=<sessionId>     one session with its stored plan and its metrics
 * POST { action: 'start', challengeId, goalOrientation?, goalStatement?, copes?, checkpointIds?,
 *        attributionId?, selfEvaluation?, adaptivePlan? }   open a session
 * POST { action: 'complete', sessionId, forethoughtScore, volitionalScore, attributionScore }
 *                                                           close it and store the maturity index
 *
 * Access: `requirePrincipal` is the first call in every handler, so no credential is 401 and a refused
 * principal never reaches the body. The owner is the verified principal's actor id; no body or query
 * field names an owner, and one that is sent is refused by the strict schemas rather than ignored. A
 * session of another owner is answered exactly like one that does not exist (404).
 *
 * Scales: the three phase scores are 0..1, the engine's own scale (`calculateSRLMaturityIndex` clamps to
 * it), not the 0..10 scale of the unused `srlEvaluateInputSchema`. The index and its tier come from
 * `@learning-hub/core/srl`; this handler adds no scoring of its own.
 */
import { z } from 'zod'
import {
  CALIBRATED_SRL_CHALLENGES,
  calculateSRLMaturityIndex,
  evaluateSRLMaturityTier,
} from '@learning-hub/core/srl'
import * as srlSessionsRepo from '@learning-hub/db/repos/srl-sessions'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const sessionIdSchema = z.string().min(1).max(80)
const scoreSchema = z.number().min(0).max(1)

const getQuerySchema = z.object({
  id: sessionIdSchema.optional(),
  limit: z.coerce.number().int().min(1).max(srlSessionsRepo.MAX_LIST).default(20),
})

const postSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('start'),
      challengeId: z.string().min(1).max(120),
      goalOrientation: z
        .enum([
          'mastery_approach',
          'mastery_avoidance',
          'performance_approach',
          'performance_avoidance',
        ])
        .optional(),
      goalStatement: z.string().trim().min(1).max(400).optional(),
      copes: z.record(z.string(), z.string().max(400)).optional(),
      checkpointIds: z.array(z.string().min(1).max(80)).max(40).optional(),
      attributionId: z.string().min(1).max(80).nullish(),
      selfEvaluation: scoreSchema.optional(),
      adaptivePlan: z.string().max(2000).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('complete'),
      sessionId: sessionIdSchema,
      forethoughtScore: scoreSchema,
      volitionalScore: scoreSchema,
      attributionScore: scoreSchema,
    })
    .strict(),
])

function notFound(): ApiError {
  return new ApiError(404, 'SRL session not found', undefined, 'session_not_found')
}

function view(row: ReturnType<typeof srlSessionsRepo.startSession>) {
  const plan = srlSessionsRepo.readPlan(row)
  return {
    id: row.id,
    challengeId: row.challengeId,
    goalOrientation: row.goalOrientation,
    goalStatement: row.goalStatement,
    copes: plan.copes,
    checkpointIds: plan.checkpointIds,
    attributionId: row.attributionId,
    selfEvaluation: row.selfEvaluation,
    adaptivePlan: row.adaptivePlan,
    status: row.status,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    metrics: srlSessionsRepo.readMetrics(row),
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const query = readQuery(req, getQuerySchema)
  if (query.id) {
    const found = srlSessionsRepo.getSession(principal.actorId, query.id)
    if (!found) throw notFound()
    return Response.json({ ok: true, session: view(found) }, { headers: noStore })
  }
  const rows = srlSessionsRepo.listSessions(principal.actorId, query.limit)
  return Response.json({ ok: true, sessions: rows.map(view) }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit', allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, postSchema)
  const owner = principal.actorId

  if (body.action === 'start') {
    const challenge = CALIBRATED_SRL_CHALLENGES[body.challengeId]
    if (!challenge) {
      throw new ApiError(
        404,
        `Unknown SRL challenge: ${body.challengeId}`,
        undefined,
        'unknown_challenge',
      )
    }
    const row = srlSessionsRepo.startSession(owner, {
      challengeId: body.challengeId,
      goalOrientation: body.goalOrientation ?? challenge.defaultGoalOrientation,
      goalStatement: body.goalStatement ?? `Master ${challenge.title} through the SRL cycle.`,
      copes: body.copes ?? { ...challenge.defaultCopes },
      checkpointIds: body.checkpointIds ?? [],
      attributionId: body.attributionId ?? null,
      selfEvaluation: body.selfEvaluation,
      adaptivePlan: body.adaptivePlan,
    })
    return Response.json({ ok: true, session: view(row) }, { status: 201, headers: noStore })
  }

  const index = calculateSRLMaturityIndex(
    body.forethoughtScore,
    body.volitionalScore,
    body.attributionScore,
  )
  const done = srlSessionsRepo.completeSession(owner, body.sessionId, {
    cyclicalMaturityIndex: index,
    maturityTier: evaluateSRLMaturityTier(index),
    forethoughtScore: body.forethoughtScore,
    volitionalScore: body.volitionalScore,
    attributionScore: body.attributionScore,
  })
  if (!done.ok) throw notFound()
  return Response.json(
    { ok: true, alreadyCompleted: done.alreadyCompleted, session: view(done.session) },
    { headers: noStore },
  )
})
