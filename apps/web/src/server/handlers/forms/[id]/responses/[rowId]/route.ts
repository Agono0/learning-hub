/**
 * GET /api/forms/:id/responses/:rowId — one response, for a deep link
 * (RLK-001). The link carries the response id and nothing else (rule 1), and
 * opening it runs the ordinary permission check against the live principal
 * (rule 2), so a saved link dies with the access that made it work.
 *
 * PATCH /api/forms/:id/responses/:rowId — triage one response (FRS-002
 * rule 2: new, read, archived). DELETE removes the response itself: the
 * response is the row, so the confirmation offers archive first (rule 10).
 */
import { z } from 'zod'
import {
  deleteSubmission,
  getSubmission,
  setSubmissionStatus,
} from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../../guard'

const patchSchema = z.object({
  status: z.enum(['new', 'read', 'archived']),
})

const rowIdParam = (req: Request) => {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.length - 1] ?? '')
}

export const GET = withRoute(async (req: Request) => {
  // Rule 2: the check is the ordinary one, run now, not a permission carried
  // in the link. A signed-out visitor never reaches the response.
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const row = getSubmission(id, rowIdParam(req))
  // Rule 4: a deleted response is gone, so this is the plain not-found and
  // never a marker that something used to be here.
  if (!row) return notFound()
  return Response.json({
    id: row.id,
    status: row.status,
    values: row.values,
    createdAt: row.createdAt,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { status } = await readJson(req, patchSchema)
  setSubmissionStatus([rowIdParam(req)], status)
  return Response.json({ status })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  deleteSubmission(rowIdParam(req))
  return Response.json({ deleted: true })
})
