/**
 * /api/notes/import/[id]/confirm — write the notes a dry run described.
 *
 * The body carries the fingerprint of the input the user reviewed. A mismatch
 * is refused before any write, so a confirmed import can never run against a
 * file that changed after the report was shown (IPT-001 rule 6). The repeat
 * choice decides what happens to objects an earlier import already created
 * (IPT-004): skip (default), update in place, or create a copy.
 */
import { z } from 'zod'
import { confirmImportJob, getImportJobInScope } from '@learning-hub/db/repos/notes-import'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.create' } as const

const confirmSchema = z.object({
  fingerprint: z.string().min(1, 'fingerprint required'),
  choice: z.enum(['skip', 'update', 'copy']).optional().default('skip'),
})

interface StoredPayload {
  notes?: {
    sourceKey: string
    title: string
    content: string
    properties?: Record<string, string>
    folderPath?: string
  }[]
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const { id } = await ctx.params
  const jobId = Number(id)
  if (!Number.isInteger(jobId) || jobId <= 0) {
    throw new ApiError(400, 'invalid import job id')
  }
  const body = await readJson(req, confirmSchema)
  // The job is addressed by id from the address, and this route WRITES it, so it is selected in the
  // caller's own scope the same way the read beside it is (#7089, #7334): `getImportJobInScope`
  // compares `import_jobs.requestedBy` to the caller's actorId, and admits a legacy 'local' row only
  // on an install with one actor. Without it any caller holding `content.create` confirmed any
  // actor's dry run, and wrote that person's parsed file contents into their own workspace (#7757).
  const job = getImportJobInScope({ actorId: principal.actorId }, jobId)
  if (!job) throw new ApiError(404, 'import job not found')

  const payload = (job.payload ?? {}) as StoredPayload
  const notes = payload.notes ?? []
  if (notes.length === 0) {
    throw new ApiError(400, 'this job has nothing to import; run the dry run again')
  }

  const result = confirmImportJob(writeScope(principal), job.id, {
    fingerprint: body.fingerprint,
    notes,
    choice: body.choice,
  })

  return Response.json({
    ok: true,
    jobId: result.job.id,
    status: result.job.status,
    created: result.created,
    copied: result.copied,
    updated: result.updated,
    skipped: result.skipped,
    links: result.links,
    bullets: result.bullets,
  })
})
