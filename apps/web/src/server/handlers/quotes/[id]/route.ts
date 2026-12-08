import { z } from 'zod'
import {
  QUOTE_CONTEXT_MAX,
  QUOTE_LANGUAGES,
  QUOTE_ROTATIONS,
  QUOTE_SOURCE_MAX,
  QUOTE_TAGS_MAX,
  normaliseQuoteTags,
} from '@learning-hub/core/quotes'
import {
  deleteQuote,
  findDuplicateQuote,
  getQuote,
  updateQuote,
} from '@learning-hub/db/repos/quotes'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

type Params = { params: Promise<{ id: string }> }

const putQuoteSchema = z
  .object({
    text: z.string().trim().min(3, 'Quote text and author are required.').optional(),
    author: z.string().trim().min(2, 'Quote text and author are required.').optional(),
    context: z
      .string()
      .max(QUOTE_CONTEXT_MAX, `Context is at most ${QUOTE_CONTEXT_MAX} characters.`)
      .nullable()
      .optional(),
    tags: z
      .array(z.string())
      .transform((t) => normaliseQuoteTags(t))
      .pipe(z.array(z.string()).max(QUOTE_TAGS_MAX))
      .optional(),
    hidden: z.boolean().optional(),
    // QTS-603: validated here so a bad value is a 400, not a column the UI cannot render.
    language: z.enum(QUOTE_LANGUAGES).optional(),
    source: z
      .string()
      .max(QUOTE_SOURCE_MAX, `Source is at most ${QUOTE_SOURCE_MAX} characters.`)
      .nullable()
      .optional(),
    rotation: z.enum(QUOTE_ROTATIONS).optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), 'Nothing to change.')

async function quoteId(params: Params['params']): Promise<number> {
  const { id } = await params
  const n = Number(id)
  if (!Number.isInteger(n) || n < 1) throw new ApiError(400, 'Invalid id')
  return n
}

/**
 * PUT /api/quotes/[id] edits a quote (QTS-303). Your own quotes accept text, author, context, tags
 * and hidden. A curated quote accepts only `hidden`: its text is the seed's key, and editing it
 * would make the next seed add the original back.
 */
export const PUT = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = await quoteId(params)
  const existing = getQuote(id)
  if (!existing) throw new ApiError(404, 'Quote not found')
  requireRowInCallerWorkspace(existing.workspaceId, principal.workspaceId)
  const body = await readJson(req, putQuoteSchema)

  const contentChange =
    body.text !== undefined ||
    body.author !== undefined ||
    body.context !== undefined ||
    body.tags !== undefined
  if (!existing.isUserAdded && contentChange) {
    throw new ApiError(403, 'Curated quotes cannot be edited. You can hide them instead.')
  }
  if (
    (body.text !== undefined || body.author !== undefined) &&
    findDuplicateQuote(body.text ?? existing.text, body.author ?? existing.author, {
      exceptId: id,
    })
  ) {
    throw new ApiError(409, 'That quote is already in your library.')
  }

  const row = updateQuote(id, body)
  if (!row) throw new ApiError(404, 'Quote not found')
  return Response.json({ quote: row })
})

/**
 * DELETE /api/quotes/[id] removes one of your own quotes with its goal pins and a sync tombstone
 * (QTS-303, QTS-403). A curated quote is refused: the seed would add it back, so hide it instead.
 */
export const DELETE = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const id = await quoteId(params)
  const existing = getQuote(id)
  if (!existing) throw new ApiError(404, 'Quote not found')
  requireRowInCallerWorkspace(existing.workspaceId, principal.workspaceId)
  if (!existing.isUserAdded) {
    throw new ApiError(403, 'Curated quotes cannot be deleted. You can hide them instead.')
  }
  deleteQuote(id)
  return Response.json({ ok: true })
})
