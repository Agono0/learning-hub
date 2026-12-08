/**
 * PATCH /api/curriculum/stages/:id { checked: boolean[] } — tick a project
 * stage's checklist. The stage is complete when every item is ticked.
 */
import { z } from 'zod'
import { setStageChecks } from '@learning-hub/db/repos/learning'
import { readJson, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../_shared'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const checksSchema = z.object({ checked: z.array(z.boolean()).max(30) })

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const id = await routeId(ctx)
  if (!id) return notFound('stage')
  const { checked } = await readJson(req, checksSchema)
  // The learner is the caller, never the body: a stage's ticks are one person's work (#7072).
  const stage = setStageChecks(writeScope(principal), id, principal.actorId, checked)
  return stage ? Response.json({ stage }) : notFound('stage')
})
