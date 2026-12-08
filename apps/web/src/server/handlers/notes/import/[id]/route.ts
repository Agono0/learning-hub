/**
 * /api/notes/import/[id] — one import job with its dry-run report.
 *
 * The report is what the wizard re-opens when a user comes back to a job, so it
 * is returned whole. The parsed payload is NOT returned: it can be megabytes of
 * file text, and the confirm step reads it from the job row itself.
 */
import { getImportJobInScope } from '@learning-hub/db/repos/notes-import'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const jobId = Number(id)
  if (!Number.isInteger(jobId) || jobId <= 0) {
    return Response.json({ error: 'invalid import job id' }, { status: 400 })
  }
  // The id comes from the address, so the capability above says nothing about this row (#7089).
  const job = getImportJobInScope({ actorId: principal.actorId }, jobId)
  if (!job) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({
    job: {
      id: job.id,
      source: job.source,
      status: job.status,
      fingerprint: job.fingerprint,
      fileName: job.fileName,
      counts: job.counts,
      createdAt: job.createdAt,
      confirmedAt: job.confirmedAt,
      completedAt: job.completedAt,
      rolledBackAt: job.rolledBackAt,
      failedReason: job.failedReason,
      mapping: job.mapping,
    },
    report: job.report,
  })
})
