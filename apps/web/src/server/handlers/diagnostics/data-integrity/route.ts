/**
 * /api/diagnostics/data-integrity — what has gone silently wrong in the learner's own data
 * (spec 22.9 REL-1001).
 *
 * GET answers from one bounded scan and writes nothing: attachment bytes nothing names, page embeds
 * that point at a file that is gone, search rows whose trash flag disagrees with the page, vectors
 * for rows that are gone, bullets under a note that is gone, wiki links to a note that is gone, and
 * relation cells pointing at a row that is gone.
 *
 * POST repairs what this lane owns, one check or all of them, each bounded, and re-reads afterwards.
 * Two checks are reported and never repaired here: a broken attachment embed is the learner's own
 * block, and a broken relation cell is repaired by `repairStoredRelation` in the relation lane, which
 * writes through the same cell path the grid uses.
 */
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import {
  findDataIntegrityProblems,
  repairDataIntegrity,
} from '@learning-hub/db/repos/data-integrity'
import {
  DATA_INTEGRITY_LIMIT,
  INTEGRITY_CHECKS,
  integrityCheckDefinition,
  integrityRepairKind,
  summarizeIntegrity,
  type IntegrityCheckId,
  type DataIntegrityReport,
} from '@learning-hub/core/integrity'
import {
  planRepair,
  recordRepair,
  recurrences,
  type RepairRequest,
} from '@learning-hub/core/integrity/repair'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

/** The ids a repair acts on stay on the server; the screen shows counts and reasons. */
function publicReport(report: DataIntegrityReport) {
  return {
    scanIncomplete: report.scanIncomplete,
    checks: report.checks.map((check) => ({
      id: check.id,
      count: check.count,
      bytes: check.bytes ?? 0,
      reasons: check.reasons,
      mode: INTEGRITY_CHECKS.find((entry) => entry.id === check.id)?.mode ?? 'report',
    })),
  }
}

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const report = findDataIntegrityProblems(db)
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    limit: DATA_INTEGRITY_LIMIT,
    summary: summarizeIntegrity(report),
    report: publicReport(report),
  })
})

const checkIds = INTEGRITY_CHECKS.map((entry) => entry.id) as [
  IntegrityCheckId,
  ...IntegrityCheckId[],
]

/** The body a repair requires: the person saw the counts, said why, and said yes. */
const repairSchema = z.object({
  confirm: z.literal(true),
  check: z.enum(['all', ...checkIds]).default('all'),
  /**
   * REL-1004 rule 3: a repair needs a person and a reason. The person comes from the session and
   * never from the body; the reason is the one thing only the person can supply, so a repair with
   * no reason is refused before anything is written.
   */
  reason: z.string().trim().min(10).max(500),
  /** Rule 5: a repair that deletes rows needs the count a person confirmed, second time. */
  confirmedRowCount: z.number().int().min(0).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const body = await readJson(req, repairSchema)

  // The counts a repair is planned against are the ones the person was shown, read again here so a
  // stale screen cannot repair a number that has since moved (#4859).
  const before = findDataIntegrityProblems(db)
  const targets =
    body.check === 'all'
      ? before.checks.filter(
          (check) => integrityCheckDefinition(check.id).mode === 'repair' && check.count > 0,
        )
      : before.checks.filter((check) => check.id === body.check)

  // A report-only check has no repair action (REL-1004 rule 1), so it is refused here rather than
  // reaching the repair with no kind to run. The screen only offers the button on repairable checks;
  // this is the same refusal for a body that names one anyway.
  if (targets.some((finding) => integrityCheckDefinition(finding.id).mode !== 'repair')) {
    throw new ApiError(
      400,
      'That check is reported, not repaired.',
      { code: 'report-only' },
      'report-only',
    )
  }

  // Rule 5, at the size of the request: the person confirms the rows the screen named, and a
  // confirmation of a different total is refused rather than read as a yes for these rows.
  const totalRows = targets.reduce((sum, finding) => sum + finding.count, 0)
  if (body.confirmedRowCount !== undefined && body.confirmedRowCount !== totalRows) {
    throw new ApiError(
      409,
      'The rows changed since the screen was read. Re-check and confirm the new count.',
      { code: 'confirmation-does-not-match', expected: totalRows },
      'confirmation-does-not-match',
    )
  }

  const planned = targets.map((finding) => ({
    finding,
    request: {
      kind: integrityRepairKind(finding.id),
      findingCount: finding.count,
      actor: principal.actorId,
      reason: body.reason,
      deletesRows: true,
      confirmedRowCount: finding.count,
    } satisfies RepairRequest,
  }))

  // Rules 1, 3 and 6 are decided before anything is written: a repair that runs and then discovers
  // it had no reason, or that its kind is not one this check owns, has already deleted rows.
  for (const { request } of planned) {
    const plan = planRepair(request)
    if (!plan.ok) {
      throw new ApiError(
        400,
        `This repair was not planned: ${plan.reason}.`,
        { code: plan.reason },
        plan.reason,
      )
    }
  }

  const result = repairDataIntegrity(db, { check: body.check })
  const checkedAt = new Date().toISOString()

  // Rules 4 and 8: the after count is the re-run's count and not the repair's own claim, and a kind
  // that still has findings after a repair is a recurrence rather than a clean fix.
  const records = planned.map(({ finding, request }) =>
    recordRepair(request, {
      afterCount: result.after.checks.find((check) => check.id === finding.id)?.count ?? 0,
      createdAt: checkedAt,
    }),
  )

  return Response.json({
    ok: true,
    checkedAt,
    cleared: result.cleared,
    bytes: result.bytes,
    outcomes: result.outcomes,
    before: summarizeIntegrity(result.before),
    after: summarizeIntegrity(result.after),
    report: publicReport(result.after),
    records,
    recurrences: recurrences(records),
  })
})
