/**
 * /api/reader/documents/:documentId/pages (spec 18/02 PDF-002, PDF-005; migration 390).
 *
 * GET -> { pages }: the stored text layer in page order, which is what search runs over. Each page says
 *      whether it has text at all and whether the layer is trustworthy, so the reader offers OCR instead of
 *      an empty selection on a scanned or garbled page.
 * PUT { pages: [{ page, text?, words? }] } -> { ok, saved }: store or replace the extracted text of those
 *      pages. Re-extracting a page replaces it rather than growing a history.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace. Page text is read with `content.read` and written with `content.edit`.
 */
import { z } from 'zod'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'
import { noteLayerChange, seedNativeLayers } from '@/server/page-text-layers'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read', 'reading.read', 'reading.write'],
} as const

const noStore = { 'cache-control': 'no-store' }
const wordSchema = z.object({
  text: z.string().max(2000),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0).max(1),
  h: z.number().min(0).max(1),
})
const putSchema = z.object({
  pages: z
    .array(
      z.object({
        page: z.number().int().min(1).max(1000000),
        text: z.string().max(2000000).optional(),
        words: z.array(wordSchema).max(20000).nullable().optional(),
      }),
    )
    .min(1)
    .max(500),
})

/**
 * Reader cap: the largest value the schema declares is one page's text at 2,000,000 characters, so
 * the cap is that at four bytes per UTF-8 character (the repo's worst-case allowance for a
 * JSON-escaped string, as in databases/import), plus room for the boxes and the wrapper. The 1 MiB
 * default refused any real page.
 */
const MAX_PAGES_BODY_BYTES = 2_000_000 * 4 + 64 * 1024

type Ctx = { params: Promise<{ id: string }> }

function documentIdOf(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'Invalid documentId', undefined, 'bad_document')
  return id
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'reading.read', allowMember: true })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.read')
  return Response.json({ pages: readingStateRepo.listPages(id) }, { headers: noStore })
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'reading.write' })
  const { id: documentId } = await ctx.params
  const docId = documentIdOf(documentId)
  sourceFor(principal, docId, 'content.edit')
  const body = await readJson(req, putSchema, { maxBytes: MAX_PAGES_BODY_BYTES })
  const saved = readingStateRepo.savePages(
    docId,
    body.pages.map((p) => ({
      page: p.page,
      words: p.words === undefined ? null : p.words,
      ...(p.text !== undefined ? { text: p.text } : {}),
    })),
  )
  // A page whose text was replaced loses its old layers' freshness, and the new text is its next native layer.
  for (const p of body.pages) if (p.text !== undefined) noteLayerChange(docId, p.page, 'replace')
  seedNativeLayers(
    docId,
    body.pages.flatMap((p) =>
      p.text !== undefined ? [{ page: p.page, text: p.text, words: p.words }] : [],
    ),
  )
  return Response.json({ ok: true, saved }, { headers: noStore })
})
