/**
 * /api/capture/link — what a captured link is filed under, and the article body the clipper
 * previews (spec 17.02 QCP-009; 17.01 CLP-002; spec 17/69 HLM-001, HLM-003).
 *
 * One fetch, two answers:
 * - `extract: 'title'` gives the title and summary a link capture is filed under, so the inbox row
 *   reads "A guide to spaced repetition" instead of a raw URL (QCP-009 rules 1 and 2). It never
 *   rewrites the body the person typed.
 * - `extract: 'article'` gives the readable Markdown the clipper's article and simplified modes
 *   preview before anything is saved (CLP-002 rules 1 and 2).
 *
 * Every refusal comes back in the one body shape `classifyImport` produces, including a fetch
 * failure, which used to answer in a different shape (HLM-003 rule 6). The order is fixed: bytes
 * first, then the character cap, then too little readable text, and exactly at a limit passes.
 * Nothing here echoes the URL, the title or a size into a refusal text.
 *
 * This route stores nothing, so it has no transaction of its own (CRL-002): the capture that keeps
 * this answer's loss list is written by `/api/hud/capture`, where the item, the loss columns and the
 * idempotency record commit together or not at all.
 */
import { z } from 'zod'
import { extractArticleFragment } from '@learning-hub/core/ingest'
import {
  MAX_ARTICLE_BYTES,
  MIN_READABLE_CHARS,
  URL_FETCH_TIMEOUT_MS,
  classifyImport,
  fetchFailureBody,
  refusalEvent,
} from '@learning-hub/core/capture/import-limits'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { BoundedFetchError, boundedFetchText } from '@/server/bounded-fetch'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const schema = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine((u) => /^https?:\/\//i.test(u), 'only http(s) URLs are allowed'),
  extract: z.enum(['title', 'article']).default('title'),
})

/** The first readable sentence, for the summary line under a link's title. */
function firstSentence(markdown: string): string | null {
  const line = markdown
    .split('\n')
    .map((l) => l.replace(/^[#>\-*\s]+/, '').trim())
    .find((l) => l.length >= 20)
  if (!line) return null
  return line.length > 240 ? `${line.slice(0, 239).trimEnd()}\u2026` : line
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const body = await readJson(req, schema)

  let fetched
  try {
    fetched = await boundedFetchText(body.url, {
      // An arbitrary host from the request: never through a transport that cannot check the
      // address it connects to.
      requirePinned: true,
      maxBytes: MAX_ARTICLE_BYTES,
      timeoutMs: URL_FETCH_TIMEOUT_MS,
      headers: { accept: 'text/html,application/xhtml+xml', 'user-agent': 'LearningHub/1.0' },
    })
  } catch (err) {
    if (err instanceof BoundedFetchError) return Response.json(fetchFailureBody(), { status: 502 })
    throw err
  }
  if (!fetched.ok) return Response.json(fetchFailureBody(), { status: 502 })

  // Bytes and the HTML character cap are decided before extraction, because extraction throws on
  // an oversized document rather than returning a refusal (HLM-001 rule 1).
  const early = classifyImport({
    kind: 'article',
    bytes: fetched.bytes,
    htmlChars: fetched.text.length,
  })
  if (early) {
    const event = refusalEvent('article', early)
    return Response.json({ ...early, event }, { status: early.status })
  }

  // CNV-001: the fidelity converter, so the answer carries what the page lost on the way to text
  // and not only the text. The loss list is what a capture row keeps beside its body.
  const article = extractArticleFragment(fetched.text, fetched.finalUrl)
  const markdown = article.conversion.markdown
  const late = classifyImport({
    kind: 'article',
    bytes: fetched.bytes,
    readableChars: markdown.length < MIN_READABLE_CHARS ? markdown.length : undefined,
  })
  if (late) {
    const event = refusalEvent('article', late)
    return Response.json({ ...late, event }, { status: late.status })
  }

  return Response.json({
    ok: true,
    url: fetched.finalUrl,
    title: article.title,
    summary: firstSentence(markdown),
    // The body only leaves the server for a preview, never for a title lookup.
    markdown: body.extract === 'article' ? markdown : null,
    chars: markdown.length,
    // CNV-001 and CNV-007: the state and the per-kind losses the item reports, so a caller that
    // saves the capture can keep them instead of throwing the conversion away.
    conversion: {
      state: article.conversion.state,
      losses: article.conversion.losses,
      sourceChars: article.conversion.sourceChars,
      textChars: article.conversion.textChars,
    },
  })
})
