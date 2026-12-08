/**
 * POST /api/forms/:id/rotate-link — rotate the public link (FRS-005 rule
 * 9): the old link stops at once. Labelled as a separate action from
 * reopening (FRS-001 rule 5).
 */
import { rotateFormLink } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { formInScopeWithActor, notFound } from '../../guard'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request) => {
  const scoped = formInScopeWithActor(req, 'content.edit')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const publicId = withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    const next = rotateFormLink(form.id, db)
    appendAuditEvent(db, {
      workspaceId: form.workspaceId,
      actor,
      action: 'form.link_rotated',
      target: form.id,
      targetTitle: form.title,
      oldValue: { publicId: form.publicId },
      newValue: { publicId: next },
    })
    return next
  })
  return Response.json({ publicId })
})
