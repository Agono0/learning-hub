/**
 * POST /api/forms/:id/purge-burst (FRS-005 rule 8). Two steps in one route:
 * `confirm: false` (default) is the preview and returns the count and ids;
 * `confirm: true` archives exactly what the preview matched and logs the
 * action. Nothing is deleted. GET suggests bursts (identical bodies).
 */
import { z } from 'zod'
import { listSubmissions, previewBurst, purgeBurst } from '@learning-hub/db/repos/forms'
import { suggestBursts } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sampleId: z.string().trim().min(1).max(200),
  since: z.string().min(1).max(40),
  until: z.string().min(1).max(40),
  confirm: z.boolean().default(false),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId, { required: true })
  const window = { since: body.since, until: body.until }
  if (!body.confirm) {
    const ids = previewBurst(id, body.sampleId, window)
    return Response.json({ preview: true, count: ids.length, ids })
  }
  const count = purgeBurst(id, body.sampleId, window, body.actorId)
  return Response.json({ preview: false, archived: count })
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { rows } = listSubmissions(id, { status: 'new', limit: 200 })
  return Response.json({
    suggestions: suggestBursts(
      rows.map((r) => ({ id: r.id, values: r.values, createdAt: r.createdAt })),
    ),
  })
})
