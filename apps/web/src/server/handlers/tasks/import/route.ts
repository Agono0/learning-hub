/**
 * /api/tasks/import — the dry run, and the list of past imports (19.08, PLN-174).
 *
 * GET   → the last imports, newest first, with whether each was undone, so the screen can offer the
 *         last one to undo.
 * POST  → a preview of a CSV file. Every row is classified as create, merge or skip and nothing is
 *         written (rule 1); the response carries the counts the confirm has to send back, so a
 *         confirm can never run against a different preview (rule 3).
 *
 * The file arrives as text, not as a multipart upload: the cap is on rows, and the core parses the
 * same text either way.
 */
import { z } from 'zod'
import { previewTaskImport } from '@learning-hub/core/import/tasks'
import { listImportBatches } from '@learning-hub/db/repos/import-batches'
import { listTaskItems } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { existingFromTasks } from '@/server/handlers/tasks/import/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

/** Enough to classify a file against the whole list; the store's own list is one person's tasks. */
const EXISTING_LIMIT = 5000

/** The csv column's declared cap. */
const MAX_CSV_CHARS = 2_000_000
/** Reader cap: the csv at its declared 2,000,000 characters, four bytes each, plus the wrapper. */
const MAX_CSV_BODY_BYTES = MAX_CSV_CHARS * 4 + 4 * 1024

const previewSchema = z.object({ csv: z.string().min(1).max(MAX_CSV_CHARS) }).strict()

/** GET /api/tasks/import — the recent imports. */
export const GET = withRoute(async (req: Request) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    batches: listImportBatches({ userId: actorId, limit: 20 }).map((b) => ({
      id: b.id,
      rowCount: b.rowCount,
      createdAt: b.createdAt,
      undoneAt: b.undoneAt,
      created: b.createdIds.length,
      filled: b.filledIds.length,
    })),
  })
})

/** POST /api/tasks/import — the preview, or the reason the file cannot be imported at all. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, previewSchema, { maxBytes: MAX_CSV_BODY_BYTES })
  const existing = existingFromTasks(
    listTaskItems({ parentId: 'any', includeDone: true, limit: EXISTING_LIMIT }),
  )
  const preview = previewTaskImport(body.csv, existing)
  if (!preview.ok) return errorJson({ error: preview.reason, code: preview.reason }, 400)
  return Response.json({ preview })
})
