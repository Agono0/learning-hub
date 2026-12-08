/**
 * /api/practice-studio/sessions (specs 42 and 43): persisted sittings of retrieval practice under load and
 * scaffolding controls.
 *
 * GET                     the owner's recent sessions; `?studio=` filters, `?limit=` caps (1..100)
 * GET ?id=<sessionId>     one session with its attempts and its evaluation
 * POST { action: 'start', studio, topic, controls? }       open a session; the response carries the controls
 *                                                           the studio will actually run (`effective`)
 * POST { action: 'attempt', sessionId, attempt }           append one answered item (append-only)
 * POST { action: 'complete', sessionId }                   close the session and store its evaluation
 *
 * Access: requirePrincipal is the first call in every handler, so no credential is 401 and a refused
 * principal never reaches the body. The owner is the verified principal's actor id. No body or query field
 * names an owner, actor or learner; one that is sent is not read. A session that belongs to someone else is
 * answered exactly like one that does not exist (404), so a refusal cannot confirm an id.
 *
 * The evaluation rules (fade, hold, rescaffold; load band; expertise reversal) are in
 * `@learning-hub/core/practice-studio`. This handler adds no scoring of its own. Manual mode (rule 9): no AI
 * is involved, so the route works with provider `none`.
 */
import { z } from 'zod'
import {
  PRACTICE_STUDIOS,
  practiceAttemptSchema,
  practiceControlsSchema,
  resolveControls,
} from '@learning-hub/core/practice-studio'
import * as practiceStudioRepo from '@learning-hub/db/repos/practice-studio'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const studioSchema = z.enum(PRACTICE_STUDIOS)
const sessionIdSchema = z.string().min(1).max(80)

const getQuerySchema = z.object({
  id: sessionIdSchema.optional(),
  studio: studioSchema.optional(),
  limit: z.coerce.number().int().min(1).max(practiceStudioRepo.MAX_LIST).default(20),
})

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('start'),
    studio: studioSchema,
    topic: z.string().trim().min(1).max(200),
    controls: practiceControlsSchema.default(() => practiceControlsSchema.parse({})),
  }),
  z.object({
    action: z.literal('attempt'),
    sessionId: sessionIdSchema,
    attempt: practiceAttemptSchema,
  }),
  z.object({ action: z.literal('complete'), sessionId: sessionIdSchema }),
])

function notFound(): ApiError {
  return new ApiError(404, 'Practice session not found', undefined, 'session_not_found')
}

function sessionSummary(row: {
  id: string
  studio: string
  topic: string
  status: string
  startedAt: string
  completedAt: string | null
}) {
  return {
    id: row.id,
    studio: row.studio,
    topic: row.topic,
    status: row.status,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
  }
}

function view(v: practiceStudioRepo.SessionView) {
  return {
    ...sessionSummary(v.session),
    controls: v.controls,
    effective: resolveControls(v.controls),
    attempts: v.attempts.map((a) => ({
      seq: a.seq,
      itemKey: a.itemKey,
      score: a.score,
      hintsUsed: a.hintsUsed,
      latencyMs: a.latencyMs,
      confidence: a.confidence,
      createdAt: a.createdAt,
    })),
    evaluation: v.evaluation,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const query = readQuery(req, getQuerySchema)
  if (query.id) {
    const found = practiceStudioRepo.getSession(principal.actorId, query.id)
    if (!found) throw notFound()
    return Response.json({ ok: true, session: view(found) }, { headers: noStore })
  }
  const rows = practiceStudioRepo.listSessions(principal.actorId, {
    studio: query.studio,
    limit: query.limit,
  })
  return Response.json({ ok: true, sessions: rows.map(sessionSummary) }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit', allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, postSchema)
  const owner = principal.actorId

  if (body.action === 'start') {
    const row = practiceStudioRepo.startSession(owner, {
      studio: body.studio,
      topic: body.topic,
      controls: body.controls,
    })
    return Response.json(
      {
        ok: true,
        session: sessionSummary(row),
        controls: body.controls,
        effective: resolveControls(body.controls),
      },
      { status: 201, headers: noStore },
    )
  }

  if (body.action === 'attempt') {
    const result = practiceStudioRepo.recordAttempt(owner, body.sessionId, body.attempt)
    if (!result.ok) {
      if (result.reason === 'not_found') throw notFound()
      throw new ApiError(
        409,
        result.reason === 'completed'
          ? 'Practice session is already completed'
          : 'Practice session has reached its item count',
        undefined,
        result.reason === 'completed' ? 'session_completed' : 'session_full',
      )
    }
    return Response.json(
      { ok: true, seq: result.attempt.seq, remaining: result.remaining },
      { status: 201, headers: noStore },
    )
  }

  const done = practiceStudioRepo.completeSession(owner, body.sessionId)
  if (!done.ok) throw notFound()
  return Response.json(
    { ok: true, alreadyCompleted: done.alreadyCompleted, session: view(done.view) },
    { headers: noStore },
  )
})
