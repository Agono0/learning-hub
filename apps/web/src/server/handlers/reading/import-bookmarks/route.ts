/**
 * POST /api/reading/import-bookmarks — a browser bookmarks export into the reading queue
 * (spec 18/06 RWF-011).
 *
 * The file is read as text by the client and posted here, so the import never touches the network
 * (rule 5) and the parser runs on the same code on web, native and CLI. The answer is the summary the
 * dialog shows: how many were added, how many were already there, how many could not be used, and
 * which folders were seen.
 */
import { z } from 'zod'
import * as readingInboxRepo from '@learning-hub/db/repos/reading-inbox'
import {
  parseBookmarksHtml,
  planBookmarksImport,
} from '@learning-hub/core/reading/bookmarks-import'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../_workspace'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const importSchema = z.object({
  html: z.string().min(1).max(8_000_000),
  /** The reason to use when a folder name matches none of the four (rule 3). */
  defaultReason: z.enum(['this_week', 'reference', 'course', 'fun']).nullable().optional(),
  fileName: z.string().trim().max(300).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = sourcesWorkspace(principal)
  const body = await readJson(req, importSchema)
  const parsed = parseBookmarksHtml(body.html)
  if (parsed.entries.length === 0 && parsed.skipped === 0) {
    throw new ApiError(422, 'no bookmarks found in the file', undefined, 'no_bookmarks')
  }
  const plan = planBookmarksImport(parsed, readingInboxRepo.readingQueueKeys({ workspaceId }), {
    defaultReason: body.defaultReason ?? null,
  })
  const saved = readingInboxRepo.addReadingQueueItems(plan.drafts, { workspaceId })
  return Response.json({
    ok: true,
    added: saved.added,
    skippedDuplicates: plan.skippedDuplicates + saved.duplicates,
    failed: plan.failed,
    folders: plan.folders,
    truncated: plan.truncated,
    fileName: body.fileName ?? null,
  })
})
