/**
 * POST /api/databases/:id/import/markdown?workspaceId=…
 *
 * DBS-306: Markdown files (a multi-file pick or a whole folder) become rows.
 * Body `{files:[{name, text}], fingerprint?}`. Without a fingerprint it only
 * previews (counts, issues, the Frontmatter property that would be added).
 * With the previewed fingerprint it commits in one transaction and returns
 * `runId`, so Undo import (`/import/rollback`) removes the whole batch.
 */
import { z } from 'zod'
import { importStoredMarkdown } from '@learning-hub/db/repos/database-markdown-import'
import { MARKDOWN_IMPORT_LIMITS } from '@learning-hub/core/databases/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, type DatabaseContext } from '../../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

/** Total text is capped in core; the body only needs room for JSON escaping on top. */
const MAX_MARKDOWN_BODY_BYTES = 6 * 1024 * 1024

const schema = z
  .object({
    files: z
      .array(
        z
          .object({
            name: z.string().min(1).max(512),
            // Per-file size is judged by the planner so an oversized file is reported, not a 400.
            text: z.string().max(MARKDOWN_IMPORT_LIMITS.fileBytes * 4),
          })
          .strict(),
      )
      .min(1)
      .max(MARKDOWN_IMPORT_LIMITS.files + 100),
    fingerprint: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const { files, fingerprint } = await readJson(req, schema, { maxBytes: MAX_MARKDOWN_BODY_BYTES })
  return databaseAction(() =>
    Response.json(importStoredMarkdown(id, databaseScope(req), files, fingerprint)),
  )
})
