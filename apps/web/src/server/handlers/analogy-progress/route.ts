/**
 * /api/analogy-progress (spec 39 file 08, APT-801).
 *
 * The analogy and apprenticeship studios kept their whole session in React
 * state, so a reload lost the active trace, the answers, the unlocked
 * principles and the last score. This route stores one snapshot per suite.
 *
 * Identity: the owner comes from the verified session on every call, through
 * `requirePrincipal`, which is the first line of both handlers. The body is
 * `.strict()`, so a client that sends an `owner`, `actorId`, `learnerId` or any
 * other identity field is refused with 400 instead of being silently ignored.
 * Nothing here ever takes an owner from the request.
 */
import { z } from 'zod'
import * as analogyProgressRepo from '@learning-hub/db/repos/analogy-progress'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const suiteId = z.string().trim().min(1).max(200)

const querySchema = z.object({ suiteId })

const bodySchema = z
  .object({
    suiteId,
    surface: z.enum(['analogy', 'apprenticeship']),
    stage: z.number().int().min(1).max(6).optional(),
    traceId: z.string().trim().max(200).nullish(),
    principleIds: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
    /** Prompt id to the learner's answer, as the studio recorded it. */
    answers: z.record(suiteId, z.string().max(4000)).optional(),
    analogyScore: z.number().min(0).max(100).nullish(),
    apprenticeshipScore: z.number().min(0).max(100).nullish(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { suiteId: id } = readQuery(req, querySchema)
  return Response.json({ ok: true, progress: analogyProgressRepo.loadAnalogyProgress(id) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const progress = analogyProgressRepo.saveAnalogyProgress(body)
  return Response.json({ ok: true, progress })
})
