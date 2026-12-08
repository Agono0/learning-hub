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
  summarizeIntegrity,
  type IntegrityCheckId,
  type DataIntegrityReport,
} from '@learning-hub/core/integrity'
import { readJson, withRoute } from '@/lib/api'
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

/** The body a repair requires: the person saw the counts and said yes. */
const repairSchema = z.object({
  confirm: z.literal(true),
  check: z.enum(['all', ...checkIds]).default('all'),
})

export const POST = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const body = await readJson(req, repairSchema)
  const result = repairDataIntegrity(db, { check: body.check })
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    cleared: result.cleared,
    bytes: result.bytes,
    outcomes: result.outcomes,
    before: summarizeIntegrity(result.before),
    after: summarizeIntegrity(result.after),
    report: publicReport(result.after),
  })
})
