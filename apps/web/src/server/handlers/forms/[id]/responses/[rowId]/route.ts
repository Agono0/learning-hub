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
import { formInScope, formInScopeWithActor, notFound } from '../../../guard'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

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
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  const row = getSubmission(form.id, rowIdParam(req))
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
  const scoped = formInScopeWithActor(req, 'content.edit')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const rowId = rowIdParam(req)
  // The response is named by the path, and the repo takes its id alone, so the row is proved to be
  // a response of the form the request named before anything is written.
  const submission = getSubmission(form.id, rowId)
  if (!submission) return notFound()
  const { status } = await readJson(req, patchSchema)
  withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    setSubmissionStatus([rowId], status, db)
    appendAuditEvent(db, {
      workspaceId: form.workspaceId,
      actor,
      action: 'form.response.status_changed',
      target: rowId,
      targetTitle: form.title,
      oldValue: { status: submission.status },
      newValue: { status },
    })
  })
  return Response.json({ status })
})

export const DELETE = withRoute(async (req: Request) => {
  const scoped = formInScopeWithActor(req, 'content.delete')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const rowId = rowIdParam(req)
  const submission = getSubmission(form.id, rowId)
  if (!submission) return notFound()
  withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    deleteSubmission(rowId, db)
    appendAuditEvent(db, {
      workspaceId: form.workspaceId,
      actor,
      action: 'form.response.deleted',
      target: rowId,
      targetTitle: form.title,
      oldValue: { status: submission.status },
      newValue: null,
    })
  })
  return Response.json({ deleted: true })
})
