/**
 * GET /api/forms/:id/abuse — the owner's abuse panel data (FRS-005 rule 7):
 * refused-submission counts per day and kind, plus the recent owner actions
 * (burst purges, restores) from the forms log.
 */
import { getForm, listAbuseCounts, listFormLog } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { formParams, notFound } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  return Response.json({ counts: listAbuseCounts(id), log: listFormLog(id).slice(0, 50) })
})
