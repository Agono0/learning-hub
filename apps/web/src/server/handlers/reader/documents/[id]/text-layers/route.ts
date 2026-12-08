/**
 * /api/reader/documents/:documentId/text-layers (spec 18/15 TLR-002, TLR-003).
 *
 * PUT { language, modelVersion, pages: [{ page, text, boxes, confidence, rtl? }] } -> { ok, stored }: store
 *      the text a recognizer produced as the next revision of each page. This is the write path an
 *      on-device recognizer calls; the text only, never a page image. The native layer stays as the older
 *      revision.
 * POST { language } -> { status, ... }: run recognition over the pages that have no text. With no
 *      recognizer configured on this build it answers `unavailable` and writes nothing.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace, and both writes need `content.edit`.
 */
import { z } from 'zod'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'
import {
  configuredRecognizer,
  runRecognition,
  storeRecognizedLayers,
} from '@/server/page-text-layers'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'reading.write'],
} as const

const noStore = { 'cache-control': 'no-store' }

const unit = z.number().min(0).max(1)
const boxSchema = z.object({
  text: z.string().max(2000),
  x0: unit,
  y0: unit,
  x1: unit,
  y1: unit,
  line: z.number().int().min(0).max(100000),
  word: z.number().int().min(0).max(100000),
})
const putSchema = z.object({
  language: z.string().min(2).max(16),
  modelVersion: z.string().min(1).max(80),
  pages: z
    .array(
      z.object({
        page: z.number().int().min(1).max(1000000),
        text: z.string().min(1).max(2000000),
        boxes: z.array(boxSchema).max(20000),
        confidence: unit,
        rtl: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(500),
})
const postSchema = z.object({ language: z.string().min(2).max(16) })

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

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'reading.write' })
  const documentId = documentIdOf((await ctx.params).id)
  sourceFor(principal, documentId, 'content.edit')
  const body = await readJson(req, putSchema, { maxBytes: MAX_PAGES_BODY_BYTES })
  const known = new Set(readingStateRepo.listPages(documentId).map((p) => p.page))
  const missing = body.pages.find((p) => !known.has(p.page))
  if (missing)
    throw new ApiError(404, `Page ${missing.page} is not in this document`, undefined, 'bad_page')
  const stored = storeRecognizedLayers(documentId, body.pages, { modelVersion: body.modelVersion })
  return Response.json({ ok: true, stored }, { headers: noStore })
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'reading.write' })
  const documentId = documentIdOf((await ctx.params).id)
  sourceFor(principal, documentId, 'content.edit')
  const body = await readJson(req, postSchema)
  const outcome = await runRecognition({
    documentId,
    language: body.language,
    recognizer: configuredRecognizer(),
  })
  if (outcome.status === 'ok')
    return Response.json(
      { status: 'ok', done: outcome.done, failed: outcome.failed, total: outcome.total },
      { headers: noStore },
    )
  return Response.json({ status: outcome.status }, { headers: noStore })
})
