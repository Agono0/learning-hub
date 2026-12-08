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
import { confirmImportJob, getImportJob } from '@learning-hub/db/repos/notes-import'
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
  const job = getImportJob(jobId)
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
