/**
 * /api/reader/documents/:id/export (spec 18/07 RAX-007): a document as one markdown file with its
 * annotations.
 *
 * GET ?format=md&annotations=0&lang=ar
 *   -> text/markdown with `Content-Disposition: attachment`, the source's SHA-256 in `x-source-hash` so a
 *      later export can be compared with this one, and the annotation count in `x-annotation-count`.
 *      404 `not_found` when the id is not a source the caller may read (the same answer a source
 *      in a workspace the caller has no seat in gets, so the two cannot be told apart).
 *      413 `export_too_large` with the size named when the file would pass 100 MB.
 *      400 `unsupported_format` for anything but markdown; PDF export needs a page renderer this build does
 *      not have, so it is refused by name instead of returning a file that is not the PDF asked for.
 *
 * The export is built from what is stored, not by re-reading the file: the source row's text and its
 * highlights. Annotations keep reading order, and a highlight whose source text no longer contains its quote
 * is marked as detached rather than dropped, because a highlight that quietly disappears is worse than one
 * that says it lost its place.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role in
 * the source's workspace, and the export reads with `content.read`. The workspace the detail is read
 * in is the row's, never the request's.
 */
import { getSourceDetail } from '@learning-hub/db/repos/reading'
import {
  EXPORT_LABELS_AR,
  EXPORT_LABELS_EN,
  exportDocumentMarkdown,
  exportFileName,
  type ExportAnnotation,
  type ExportLabels,
} from '@learning-hub/core/reading/export'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.export', 'content.read', 'reading.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

/** The size past which an export is refused, in bytes (RAX-007 rule 5). */
export const EXPORT_MAX_BYTES = 100 * 1024 * 1024

type Params = { params: Promise<{ id: string }> }

function humanSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** SHA-256 of the exported text, hex. The browser and Node both expose this through Web Crypto. */
async function sha256(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * The guard answers the same 404 for a source that is not there and one in a workspace the caller
 * has no seat in, which is the property that keeps ids from leaking; a 403 (a seat without
 * `content.read`) passes through.
 */
export const GET = withRoute(async (req: Request, ctx: Params) => {
  const principal = requirePrincipal(req, { capability: 'reading.read', allowMember: true })
  // A document taken out as a file is egress: the read capability says who may open it,
  // and this one says who may take it away.
  requirePrincipal(req, { capability: 'content.export', allowMember: true })
  const { id } = await ctx.params
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId < 1) {
    throw new ApiError(400, 'A document id is required', undefined, 'invalid_id')
  }
  const source = sourceFor(principal, sourceId, 'content.read')
  const workspaceId = source.workspaceId
  const url = new URL(req.url)
  const format = (url.searchParams.get('format') ?? 'md').toLowerCase()
  if (format !== 'md' && format !== 'markdown') {
    throw new ApiError(
      400,
      'This build exports markdown only; PDF export needs a page renderer it does not have.',
      undefined,
      'unsupported_format',
    )
  }
  const detail = getSourceDetail(sourceId, { workspaceId })
  if (!detail) {
    throw new ApiError(404, 'That document was not found', undefined, 'document_not_found')
  }

  const withAnnotations = url.searchParams.get('annotations') !== '0'
  const labels: ExportLabels =
    url.searchParams.get('lang') === 'ar' ? EXPORT_LABELS_AR : EXPORT_LABELS_EN
  const body = detail.source.content ?? ''
  const annotations: ExportAnnotation[] = withAnnotations
    ? detail.highlights.map((highlight) => ({
        quote: highlight.text,
        note: highlight.note,
        page: null,
        section: body.includes(highlight.text) ? null : labels.detached,
      }))
    : []

  const markdown = exportDocumentMarkdown({
    title: detail.source.title,
    url: detail.source.url,
    exportDate: new Date().toISOString().slice(0, 10),
    annotations,
    labels,
  })

  const bytes = new TextEncoder().encode(markdown).byteLength
  if (bytes > EXPORT_MAX_BYTES) {
    return Response.json(
      {
        code: 'export_too_large',
        error: `This export would be ${humanSize(bytes)}, over the ${humanSize(EXPORT_MAX_BYTES)} limit.`,
        bytes,
        limit: EXPORT_MAX_BYTES,
      },
      { status: 413, headers: noStore },
    )
  }

  return new Response(markdown, {
    headers: {
      ...noStore,
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="${exportFileName(detail.source.title)}"`,
      'x-source-hash': await sha256(markdown),
      'x-annotation-count': String(annotations.length),
    },
  })
})
