/**
 * GET /api/forms/:id/abuse — the owner's abuse panel data (FRS-005 rule 7):
 * refused-submission counts per day and kind, plus the recent owner actions
 * (burst purges, restores) from the forms log, and today's upload storage
 * against the daily cap (FFM-006 rule 10, builder only).
 */
import {
  listAbuseCounts,
  listFormLog,
  uploadBytesSince,
} from '@learning-hub/db/repos/forms'
import { effectiveDailyCap, uploadDayStart, type UploadRules } from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  const form = getOwnedForm(principal, id)
  if (!form) return notFound()
  // FFM-006 rule 10: the builder sees today's upload storage against the cap.
  const rules = (form.settings as { uploads?: UploadRules }).uploads
  const since = uploadDayStart()
  return Response.json({
    counts: listAbuseCounts(id),
    log: listFormLog(id).slice(0, 50),
    storage: {
      enabled: Boolean(rules),
      dayStart: since,
      usedBytes: uploadBytesSince(id, since),
      capBytes: effectiveDailyCap(rules),
    },
  })
})
