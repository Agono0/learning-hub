/**
 * /api/curriculum/courses/:id/certificate
 * GET  → { issued, eligible, missing }
 * POST → issue it when the course rules are met (idempotent: re-posting returns
 *        the same certificate). Not yet eligible → 409 with what is missing.
 */
import { getCourseOverview, issueCertificate } from '@learning-hub/db/repos/learning'
import { withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'exam.read' })
  const { actorId } = principal
  const id = await routeId(ctx)
  const overview = id ? getCourseOverview(writeScope(principal), id, actorId) : null
  if (!overview) return notFound('course')
  return Response.json({
    course: { title: overview.course.title, emoji: overview.course.emoji },
    ...overview.certificate,
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'exam.sit' })
  const { actorId } = principal
  const id = await routeId(ctx)
  if (!id) return notFound('course')
  const result = issueCertificate(writeScope(principal), id, actorId)
  if (result.missing.includes('Course not found')) return notFound('course')
  if (!result.issued)
    return Response.json({ error: 'Not eligible yet', missing: result.missing }, { status: 409 })
  return Response.json({ issued: result.issued })
})
