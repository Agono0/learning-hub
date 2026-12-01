/**
 * /api/marketplace/reports (spec 07.03 MKT-202, migrations 296).
 *
 * POST { reportId, itemId, reason, note?, engaged? } -> { ok, report }
 *   400 { error, code, path } when the reason is not in the fixed list or "other" has no note
 *   409 { error, code: 'duplicate' } when this key already reported this item
 *
 * The reporter key is the session's actor, never a field in the payload, so one person cannot file
 * reports as somebody else and one key counts once per item. Whether the reporter had engaged with
 * the item is recorded, because the auto-hide threshold counts only engaged reporters.
 */
import { z } from 'zod'
import {
  REPORT_REASONS,
  reportProblem,
  type ItemReport,
  type ReportReason,
} from '@learning-hub/core/online/reports'
import { addReport, listReports, ReportConflictError } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { safeMessage } from '@/server/handlers/errors'
import { requirePrincipal } from '@/lib/auth'

const postSchema = z.object({
  reportId: z.string().min(1).max(80),
  itemId: z.string().min(1).max(120),
  reason: z.enum(REPORT_REASONS),
  note: z.string().max(1000).optional(),
  engaged: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, postSchema)
  const existing: ItemReport[] = listReports(body.itemId).map((row) => ({
    itemId: row.itemId,
    reporterKey: row.reporterKey,
    reason: row.reason as ReportReason,
    note: row.note ?? undefined,
    createdAt: Date.parse(row.createdAt),
    engaged: row.engaged === 1,
  }))
  const problem = reportProblem(
    {
      itemId: body.itemId,
      reporterKey: principal.actorId,
      reason: body.reason,
      note: body.note,
      engaged: body.engaged ?? false,
      createdAt: Date.now(),
    },
    existing,
  )
  if (problem === 'duplicate') {
    return Response.json(
      { error: 'This key already reported this item.', code: 'duplicate' },
      { status: 409 },
    )
  }
  if (problem) {
    return Response.json(
      {
        error: 'This report cannot be accepted.',
        code: problem,
        path: problem === 'note_required' ? 'note' : 'reason',
      },
      { status: 400 },
    )
  }
  try {
    const row = addReport({
      reportId: body.reportId,
      itemId: body.itemId,
      reporterKey: principal.actorId,
      reason: body.reason,
      note: body.note,
      engaged: body.engaged ?? false,
    })
    return Response.json({ ok: true, report: row })
  } catch (error) {
    if (error instanceof ReportConflictError) {
      return Response.json({ error: safeMessage(error), code: 'duplicate' }, { status: 409 })
    }
    throw error
  }
})
