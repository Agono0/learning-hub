/**
 * /api/search/export — a set of shared-search results as a file (spec 09 COL-432).
 *
 * POST { workspaceId, query, filters, format, locale?, rows[] }
 *   -> 200 { ok, fileName, mimeType, body, rowCount, leftOutCount }
 *   -> 400 { ok: false, reason, messageKey, rowCount?, cap?, leftOutCount? }
 *
 * The caller sends the rows it is showing. The route does not run a search of its own: an export
 * that could reach past the visible set would be a second, quieter search with different limits
 * (rule 1). Rows the searcher cannot act on arrive marked `actionable: false` and are left out and
 * counted by the core module, so the file says how much it does not contain (rule 3).
 *
 * The file body comes back in the JSON envelope rather than as a stream: it is bounded by the
 * 10,000-row cap, the client already knows the query, and one envelope keeps the refusal reasons
 * readable instead of turning a cap into a truncated download.
 */
import { z } from 'zod'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import { createAppTranslator } from '@/lib/app-translator'
import {
  SEARCH_EXPORT_FORMATS,
  exportSearchResults,
  type SearchExportFormat,
} from '@learning-hub/core/search/export'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const rowSchema = z.object({
  title: z.string().max(500),
  author: z.string().max(200),
  date: z.string().max(60),
  snippet: z.string().max(2000),
  actionable: z.boolean(),
})

const postSchema = z.object({
  workspaceId: z.string().min(1).max(200),
  query: z.string().min(1).max(400),
  filters: z.array(z.string().max(200)).max(50).optional(),
  format: z.string().max(20),
  locale: z.string().max(20).optional(),
  // Room for the module to refuse over-cap sets with their real count instead of a 400 from here.
  rows: z.array(rowSchema).max(20_000),
})

function scopedWorkspace(req: Request, workspaceId: string) {
  requirePrincipal(req, { workspaceId })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
}

/** The header lines are file content, so the locale comes from the caller, then the request. */
function localeFor(req: Request, asked?: string): string {
  if (asked) return asked
  const header = req.headers.get('accept-language') ?? ''
  return header.split(',')[0]?.trim() || 'en'
}

/** 8 MiB: a result set at the 10,000-row cap is about 1.2 MB of JSON, so the cap answer carries its count. */
const MAX_EXPORT_BODY_BYTES = 8 * 1024 * 1024

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  // A set at the 10,000-row cap is about 1.2 MB of JSON, over the 1 MB default: without room for
  // it the cap refusal would arrive as a bare 413 with no count, which is the answer rule 5 says
  // not to give. Anything past this bound is beyond the cap anyway and still gets its 413.
  const body = await readJson(req, postSchema, { maxBytes: MAX_EXPORT_BODY_BYTES })
  scopedWorkspace(req, body.workspaceId)
  if (!(SEARCH_EXPORT_FORMATS as readonly string[]).includes(body.format))
    throw new ApiError(400, 'Unknown export format')

  const out = exportSearchResults({
    format: body.format as SearchExportFormat,
    query: body.query,
    filters: body.filters ?? [],
    rows: body.rows,
    t: createAppTranslator(localeFor(req, body.locale), 'latn').t,
  })
  if (!out.ok) {
    return Response.json(
      {
        ok: false,
        reason: out.reason,
        messageKey: out.messageKey,
        rowCount: 'rowCount' in out ? out.rowCount : undefined,
        cap: 'cap' in out ? out.cap : undefined,
        leftOutCount: 'leftOutCount' in out ? out.leftOutCount : undefined,
      },
      { status: 400 },
    )
  }
  return Response.json({
    ok: true,
    fileName: out.fileName,
    mimeType: out.mimeType,
    body: out.body,
    rowCount: out.rowCount,
    leftOutCount: out.leftOutCount,
  })
})
