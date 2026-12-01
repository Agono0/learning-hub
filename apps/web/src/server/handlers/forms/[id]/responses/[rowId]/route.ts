/**
 * PATCH /api/forms/:id/responses/:rowId — triage one response (FRS-002
 * rule 2: new, read, archived). DELETE removes the response itself: the
 * response is the row, so the confirmation offers archive first (rule 10).
 */
import { z } from 'zod'
import { deleteSubmission, getForm, setSubmissionStatus } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../../guard'

const patchSchema = z.object({
  status: z.enum(['new', 'read', 'archived']),
})

const rowIdParam = (req: Request) => {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.length - 1] ?? '')
}

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  const { status } = await readJson(req, patchSchema)
  setSubmissionStatus([rowIdParam(req)], status)
  return Response.json({ status })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  deleteSubmission(rowIdParam(req))
  return Response.json({ deleted: true })
})
