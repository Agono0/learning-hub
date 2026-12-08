/**
 * /api/deletion-requests/record — the record of a deletion, as a download (spec 22.17, REL-1907).
 *
 * Rule 3: a person can download the record before the run, and the download states the scheduled
 * date. Rule 4: after the run the record is available without an account, which is why this route
 * answers from the audit row (counts and the date) rather than from the request row it no longer
 * has. Rule 2: the record carries the counts and no personal content.
 *
 * The copy is English here. The screen that offers the download is in both languages; this file is
 * the record itself, and a later sender would have to add a locale before it posts one.
 */
import {
  deletionAuditFor,
  deletionPlanFor,
  currentDeletionRequest,
} from '@learning-hub/db/repos/account-deletion'
import { deletionConfirmation, scheduledRecordLine } from '@learning-hub/core/deletion/confirm'
import { deletionPlan } from '@learning-hub/core/deletion/registry'
import { DELETION_INVENTORY } from '@learning-hub/db/deletion-inventory'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

function download(body: string, filename: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')

  const audit = deletionAuditFor(principal.actorId)
  if (audit) {
    const plan = deletionPlan(audit.countsJson ?? {}, DELETION_INVENTORY)
    const confirmation = deletionConfirmation({
      accountAddress: '',
      completedAt: audit.at,
      plan,
      counts: audit.countsJson ?? {},
      registry: DELETION_INVENTORY,
    })
    return download(
      [confirmation.subject, '', confirmation.body].join('\n'),
      'account-deletion-record.txt',
    )
  }

  const request = currentDeletionRequest(principal.actorId)
  if (!request) {
    return Response.json(
      { ok: false, error: 'No deletion request or completed deletion for this account.' },
      { status: 404 },
    )
  }
  const plan = deletionPlanFor(principal.actorId)
  const body = [
    scheduledRecordLine(request.scheduledFor, plan),
    '',
    'What will be removed:',
    ...plan.deletes.map((entry) => `- ${entry.table}: ${entry.count}`),
    '',
    'What will be kept:',
    ...plan.keeps.map((entry) => `- ${entry.table}: ${entry.count}. ${entry.reason}`),
  ].join('\n')
  return download(body, 'account-deletion-scheduled.txt')
})
