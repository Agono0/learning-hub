import { z } from 'zod'
import {
  QUOTE_CONTEXT_MAX,
  QUOTE_LANGUAGES,
  QUOTE_ROTATIONS,
  QUOTE_SOURCE_MAX,
  QUOTE_TAGS_MAX,
  isQuoteLanguage,
  normaliseQuoteTags,
} from '@learning-hub/core/quotes'
import {
  createQuote,
  findDuplicateQuote,
  getDailyQuote,
  getRandomQuote,
  listQuotes,
  updateQuote,
  type QuoteLike,
  type QuoteRow,
} from '@learning-hub/db/repos/quotes'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const createQuoteSchema = z.object({
  text: z.string().trim().min(3, 'Quote text and author are required.'),
  author: z.string().trim().min(2, 'Quote text and author are required.'),
  context: z
    .string()
    .max(QUOTE_CONTEXT_MAX, `Context is at most ${QUOTE_CONTEXT_MAX} characters.`)
    .optional(),
  // Tags are trimmed, lowercased and de-duplicated on write (QTS-202), so the cap counts what is stored.
  tags: z
    .array(z.string())
    .transform((t) => normaliseQuoteTags(t))
    .pipe(z.array(z.string()).max(QUOTE_TAGS_MAX))
    .optional(),
  // QTS-603: one language field, validated against the three accepted values, so a bad
  // value is a 400 rather than a column the UI cannot render.
  language: z.enum(QUOTE_LANGUAGES).optional(),
  source: z
    .string()
    .max(QUOTE_SOURCE_MAX, `Source is at most ${QUOTE_SOURCE_MAX} characters.`)
    .nullable()
    .optional(),
  rotation: z.enum(QUOTE_ROTATIONS).optional(),
})

const favoriteQuoteSchema = z.object({
  id: z.coerce.number().int('id must be an integer'),
  favorite: z.boolean(),
})

/** GET /api/quotes?mode=daily|random|all&tag=learning&q=streak */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const mode = url.searchParams.get('mode') ?? 'daily'
  const tag = url.searchParams.get('tag')
  const q = url.searchParams.get('q')?.toLowerCase()
  // QTS-603: `lang` is one of the three accepted languages or 'all'. Anything else is a 400, so a
  // typo never silently empties the library.
  const langParam = url.searchParams.get('lang')
  if (langParam !== null && langParam !== 'all' && !isQuoteLanguage(langParam)) {
    return Response.json({ error: 'lang must be en, ar, other or all' }, { status: 400 })
  }
  const language = langParam === 'all' ? null : langParam
  const dateParam = url.searchParams.get('date')
  // The browser sends its own local day so the pick follows the user's day, not the server's (QTS-506).
  if (dateParam !== null && !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return Response.json({ error: 'date must be YYYY-MM-DD' }, { status: 400 })
  }

  if (mode === 'daily') {
    const { quote, date, filtered } = getDailyQuote({
      tag,
      search: q,
      language,
      date: dateParam ?? undefined,
    })
    return Response.json({ quote, date, filtered })
  }
  if (mode === 'random') {
    const quote = getRandomQuote({ tag, search: q, language })
    return Response.json({ quote })
  }
  const { quotes, total } = listQuotes({ tag, search: q, language })
  return Response.json({ quotes, total })
})

/** POST /api/quotes { text, author, context?, tags? } — add a user quote. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // The library is the caller's (#8327). The scope comes from the principal and never from the body,
  // so a quote cannot be filed into a workspace the caller does not hold; an install with no
  // workspace to name writes null, which is the install's own library.
  const { workspaceId } = writeScope(principal)
  const body = await readJson(req, createQuoteSchema)
  if (findDuplicateQuote(body.text, body.author)) {
    throw new ApiError(409, 'That quote is already in your library.')
  }
  const row = createQuote({
    workspaceId,
    text: body.text,
    author: body.author,
    context: body.context,
    tags: body.tags,
    language: body.language,
    source: body.source,
    rotation: body.rotation,
  })
  return Response.json({ quote: row }, { status: 201 })
})

/** PATCH /api/quotes { id, favorite } sets the favourite flag; both fields are required. */
export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, favoriteQuoteSchema)
  const row = updateQuote(body.id, { favorite: body.favorite })
  if (!row) return Response.json({ error: 'Quote not found' }, { status: 404 })
  return Response.json({ quote: row })
})

export type { QuoteLike, QuoteRow }
