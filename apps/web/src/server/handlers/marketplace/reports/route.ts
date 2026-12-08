/**
 * /api/marketplace/reports (spec 07.03 MKT-202, migrations 296).
 *
 * GET  the review queue: every item with live reports, the engaged count that decides auto-hide,
 *      the age of the oldest report, and the last decision recorded against it
 * POST { reportId, itemId, reason, note?, engaged? } -> { ok, report }
 *   400 { error, code, path } when the reason is not in the fixed list or "other" has no note
 *   409 { error, code: 'duplicate' } when this key already reported this item
 *
 * The reporter key is the session's actor, never a field in the payload, so one person cannot file
 * reports as somebody else and one key counts once per item.
 *
 * Filing a report is open to any signed-in person; READING the queue is not. The queue carries what
 * reporters wrote in confidence and it is the screen decisions are made from, so GET requires the
 * `marketplace.moderate` allowlist grant and answers 403 `moderator_required` without one. Whether the reporter had engaged with
 * the item is recorded, because the auto-hide threshold counts only engaged reporters.
 */
import { z } from 'zod'
import {
  AUTO_HIDE_REPORTS,
  REPORT_REASONS,
  activeReports,
  reportProblem,
  shouldAutoHide,
  type ItemReport,
  type ReportReason,
} from '@learning-hub/core/online/reports'
import {
  addReport,
  allActions,
  allReports,
  listReports,
  ReportConflictError,
} from '@learning-hub/db/repos/marketplace-trust'
import { readJson, withRoute } from '@/lib/api'
import { safeMessage } from '@/server/handlers/errors'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { moderationRefusal } from '../moderator'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const postSchema = z.object({
  reportId: z.string().min(1).max(80),
  itemId: z.string().min(1).max(120),
  reason: z.enum(REPORT_REASONS),
  note: z.string().max(1000).optional(),
  engaged: z.boolean().optional(),
})

export interface QueueEntry {
  itemId: string
  reportCount: number
  engagedCount: number
  autoHide: boolean
  oldestAt: number | null
  reasons: { reason: ReportReason; count: number }[]
  notes: { reason: ReportReason; note: string }[]
  lastDecision: { action: string; reviewer: string; reason: string | null; at: number } | null
  /** True while no decision has been recorded since the newest live report. */
  open: boolean
}

/**
 * The queue a reviewer works from. Reporter identities never leave this function: the reviewer sees
 * counts, reasons and notes, which is what a decision needs, and rule 6 keeps the reporter private
 * from the author.
 */
export function reportQueue(now: number = Date.now()): QueueEntry[] {
  const reports = allReports()
  const decisions = allActions()
  const byItem = new Map<string, ItemReport[]>()
  for (const row of reports) {
    const list = byItem.get(row.itemId) ?? []
    list.push({
      itemId: row.itemId,
      reporterKey: row.reporterKey,
      reason: row.reason as ReportReason,
      note: row.note ?? undefined,
      createdAt: Date.parse(row.createdAt),
      engaged: row.engaged === 1,
    })
    byItem.set(row.itemId, list)
  }
  const entries: QueueEntry[] = []
  for (const [itemId, all] of byItem) {
    const live = activeReports(all, now)
    if (live.length === 0) continue
    const newest = Math.max(...live.map((report) => report.createdAt))
    const mine = decisions.filter((row) => row.itemId === itemId)
    const last = mine[mine.length - 1]
    const counts = new Map<ReportReason, number>()
    for (const report of live) counts.set(report.reason, (counts.get(report.reason) ?? 0) + 1)
    entries.push({
      itemId,
      reportCount: live.length,
      engagedCount: new Set(live.filter((r) => r.engaged).map((r) => r.reporterKey)).size,
      autoHide: shouldAutoHide(live),
      oldestAt: Math.min(...live.map((report) => report.createdAt)),
      reasons: [...counts.entries()].map(([reason, count]) => ({ reason, count })),
      notes: live
        .filter((report) => report.note)
        .map((report) => ({ reason: report.reason, note: report.note! })),
      lastDecision: last
        ? {
            action: last.action,
            reviewer: last.reviewer,
            reason: last.reason,
            at: Date.parse(last.createdAt),
          }
        : null,
      open: !last || Date.parse(last.createdAt) < newest,
    })
  }
  return entries.sort((a, b) => {
    if (a.open !== b.open) return a.open ? -1 : 1
    return (a.oldestAt ?? 0) - (b.oldestAt ?? 0)
  })
}

export const GET = withRoute(async (req: Request) => {
  const refusal = moderationRefusal(requirePrincipal(req))
  if (refusal) return refusal
  const now = Date.now()
  return Response.json({
    items: reportQueue(now),
    now,
    autoHideThreshold: AUTO_HIDE_REPORTS,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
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
