/**
 * POST /api/exam-profiles/from-attempt { attemptId } - a new profile built from
 * how a past sitting was assembled (spec 24/01 ARE-018 rule 2). The config is
 * the sitting's own snapshot; the new profile starts unshared.
 */
import { z } from 'zod'
import { examProfilesRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const fromAttemptSchema = z.object({ attemptId: z.number().int().positive() })

/** POST /api/exam-profiles/from-attempt. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { attemptId } = await readJson(req, fromAttemptSchema)
  const profile = examProfilesRepo.createExamProfileFromAttempt(attemptId)
  if (!profile) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  return Response.json({ profile }, { status: 201 })
})
