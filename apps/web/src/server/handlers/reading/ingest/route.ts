/**
 * /api/reading/ingest — runtime-neutral remote & structured source ingestion:
 * - `mode: 'url'`     → fetches web article via `boundedFetchText` & extracts clean Markdown
 * - `mode: 'youtube'` → fetches YouTube watch page & timedtext captions via `boundedFetchText`
 * - `mode: 'epub'`    → extracts base64-encoded `.epub` archive via `extractEpubBytes`
 * - `mode: 'markdown'`→ saves Markdown/plain text with optional priority & URL
 */
import { z } from 'zod'
import {
  extractArticleFromHtml,
  extractEpubBytes,
  extractYoutubeCaptionTrackFromHtml,
  extractYoutubeVideoId,
  parseYoutubeCaptionPayload,
} from '@learning-hub/core/ingest'
import { splitMarkdownBook } from '@learning-hub/core/reading/book-structure'
import { createSource } from '@learning-hub/db/repos/reading'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../_workspace'
import { boundedFetchText, BoundedFetchError } from '@/server/bounded-fetch'
import {
  persistImportedBook,
  persistImportedFixedBook,
  refuseOversizedPagePlan,
} from '@/server/reading-book'

export const access = { public: false, scope: 'actor', capability: 'content.create' } as const

/** Article HTML cap: real pages are well under 5 MB; larger bodies are refused, not truncated. */
const MAX_ARTICLE_BYTES = 5 * 1024 * 1024
/** EPUB base64 payload cap, matching the 50 MB apkg import contract. */
const MAX_EPUB_BASE64 = 50 * 1024 * 1024
/** Reader cap: the base64 payload above plus the JSON wrapper and the title around it. */
const MAX_INGEST_BODY_BYTES = MAX_EPUB_BASE64 + 64 * 1024
import { codedHtmlLimit } from '../_codes-html'
import { safeMessage } from '../../errors'

const ingestSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('url'),
    url: z
      .string()
      .trim()
      .url()
      .refine((u) => /^https?:\/\//i.test(u), 'only http(s) URLs are allowed'),
    title: z.string().trim().max(300).optional(),
    priority: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    mode: z.literal('youtube'),
    url: z.string().trim().min(5).max(500),
    title: z.string().trim().max(300).optional(),
    priority: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    mode: z.literal('epub'),
    base64: z.string().min(16).max(MAX_EPUB_BASE64, 'EPUB payload exceeds the 50MB base64 limit'),
    title: z.string().trim().max(300).optional(),
    priority: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    mode: z.literal('markdown'),
    title: z.string().trim().min(1).max(300),
    content: z.string().trim().min(1),
    url: z
      .string()
      .trim()
      .max(500)
      .refine((u) => /^https?:\/\//i.test(u), 'only http(s) URLs are allowed')
      .optional(),
    priority: z.number().int().min(0).max(100).optional(),
  }),
])

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '')
  if (typeof atob === 'function') {
    const bin = atob(clean)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  const G = globalThis as unknown as {
    Buffer?: { from(s: string, enc: 'base64'): Uint8Array }
  }
  if (G.Buffer) return new Uint8Array(G.Buffer.from(clean, 'base64'))
  throw new Error('Base64 decoder unavailable')
}

const MAX_YOUTUBE_PAGE_BYTES = 5 * 1024 * 1024
const MAX_YOUTUBE_CAPTION_BYTES = 2 * 1024 * 1024

/** Fixed, generic failure for a refused or failed YouTube fetch: never echoes a URL or message. */
function youtubeFetchFailure(err: unknown, what: 'page' | 'captions'): Response {
  const subject = what === 'page' ? 'the YouTube page' : 'the caption track'
  if (err instanceof BoundedFetchError && err.code === 'too-large') {
    return Response.json(
      { ok: false, error: `${subject} is too large to import`, code: 'fetch_too_large' },
      { status: 413 },
    )
  }
  if (err instanceof BoundedFetchError && err.code === 'blocked') {
    return Response.json(
      { ok: false, error: `Fetching ${subject} was refused for safety`, code: 'fetch_blocked' },
      { status: 502 },
    )
  }
  return Response.json(
    { ok: false, error: `Could not fetch ${subject}`, code: 'fetch_failed' },
    { status: 502 },
  )
}

export const POST = withRoute(async (req: Request) => {
  // A source is written into the caller's workspace; see reading/route.ts. The rule lives in one
  // place (`sourcesWorkspace`), so the write and the read that follows it cannot disagree.
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.create' }))
  const body = await readJson(req, ingestSchema, { maxBytes: MAX_INGEST_BODY_BYTES })
  const priority = body.priority ?? 50

  if (body.mode === 'url') {
    let html: string
    try {
      const res = await boundedFetchText(body.url, {
        // An arbitrary host from the request: never through a transport that cannot check the
        // address it connects to.
        requirePinned: true,
        allowHttp: true,
        maxBytes: MAX_ARTICLE_BYTES,
        timeoutMs: 20_000,
        headers: {
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; LearningHUB/1.0)',
        },
      })
      if (!res.ok) {
        return Response.json(
          { ok: false, error: `Could not fetch URL (HTTP ${res.status})`, code: 'fetch_failed' },
          { status: 502 },
        )
      }
      html = res.text
    } catch (err) {
      if (err instanceof BoundedFetchError && err.code === 'blocked') {
        throw new ApiError(400, err.message, undefined, 'fetch_blocked')
      }
      if (err instanceof BoundedFetchError && err.code === 'too-large') {
        throw new ApiError(
          413,
          'The page is too large to import (5MB limit)',
          undefined,
          'page_too_large',
        )
      }
      return Response.json(
        {
          ok: false,
          error: `Network error fetching URL: ${err instanceof Error ? safeMessage(err) : 'failed'}`,
          code: 'fetch_failed',
        },
        { status: 502 },
      )
    }

    let extracted: ReturnType<typeof extractArticleFromHtml>
    try {
      extracted = extractArticleFromHtml(html, body.url)
    } catch (err) {
      throw codedHtmlLimit(err) ?? err
    }
    if (!extracted.content || extracted.content.length < 40) {
      throw new ApiError(
        422,
        'Page returned too little readable article text (JavaScript-gated or paywalled) — paste the article text in the Markdown tab instead.',
        undefined,
        'no_readable_text',
      )
    }

    const source = createSource({
      workspaceId,
      kind: 'article',
      title: body.title || extracted.title,
      url: body.url,
      content: extracted.content,
      priority,
    })
    return Response.json({ ok: true, source, characters: extracted.content.length })
  }

  if (body.mode === 'youtube') {
    const videoId = extractYoutubeVideoId(body.url)
    if (!videoId) {
      throw new ApiError(
        400,
        'Enter a valid YouTube video URL (youtube.com/watch?v=… or youtu.be/…)',
        undefined,
        'invalid_youtube_url',
      )
    }
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`

    // Both requests are bounded (https, public destination, pinned on Node, manual redirects,
    // byte cap). The caption URL comes from the fetched page, so it gets no extra trust. No
    // host allowlist: caption URL hosts are undocumented and vary, so one would risk breaking
    // valid captions without a source to check it against.
    let watchHtml: string
    try {
      const watchRes = await boundedFetchText(`${canonicalUrl}&hl=en`, {
        maxBytes: MAX_YOUTUBE_PAGE_BYTES,
        timeoutMs: 20_000,
        headers: {
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': 'Mozilla/5.0 (compatible; LearningHUB/1.0)',
        },
      })
      if (!watchRes.ok) {
        return Response.json(
          {
            ok: false,
            error: `YouTube page fetch failed (HTTP ${watchRes.status})`,
            code: 'fetch_failed',
          },
          { status: 502 },
        )
      }
      watchHtml = watchRes.text
    } catch (err) {
      return youtubeFetchFailure(err, 'page')
    }

    const { title: pageTitle, captionUrl } = extractYoutubeCaptionTrackFromHtml(watchHtml)
    if (!captionUrl) {
      return Response.json(
        {
          ok: false,
          error:
            'Captions are unavailable or disabled on this YouTube video — click "Show transcript" on YouTube and paste it in the Markdown tab.',
          code: 'captions_unavailable',
        },
        { status: 422 },
      )
    }

    let captionText: string
    try {
      const capRes = await boundedFetchText(captionUrl, {
        // The caption URL comes from the fetched page, so it is an arbitrary host too.
        requirePinned: true,
        maxBytes: MAX_YOUTUBE_CAPTION_BYTES,
        timeoutMs: 20_000,
      })
      if (!capRes.ok) {
        return Response.json(
          {
            ok: false,
            error: `Caption track download failed (HTTP ${capRes.status})`,
            code: 'fetch_failed',
          },
          { status: 502 },
        )
      }
      captionText = capRes.text
    } catch (err) {
      return youtubeFetchFailure(err, 'captions')
    }
    const transcript = parseYoutubeCaptionPayload(captionText)
    if (!transcript) {
      return Response.json(
        {
          ok: false,
          error:
            'Caption track returned no text — paste the transcript manually in the Markdown tab.',
          code: 'captions_empty',
        },
        { status: 422 },
      )
    }

    const source = createSource({
      workspaceId,
      kind: 'youtube',
      title: body.title || pageTitle,
      url: canonicalUrl,
      content: transcript,
      priority,
    })
    return Response.json({ ok: true, source, characters: transcript.length })
  }

  if (body.mode === 'epub') {
    const bytes = base64ToBytes(body.base64)
    let extracted: ReturnType<typeof extractEpubBytes>
    try {
      extracted = extractEpubBytes(bytes)
    } catch (err) {
      throw (
        codedHtmlLimit(err) ??
        new ApiError(
          400,
          err instanceof Error ? err.message : 'Invalid EPUB',
          undefined,
          'invalid_epub',
        )
      )
    }
    // An over-bound page plan is refused before anything is written, so a refused book leaves no half-import behind.
    refuseOversizedPagePlan(extracted)
    const source = createSource({
      workspaceId,
      kind: 'epub',
      title: body.title || extracted.title,
      content: extracted.content,
      priority,
    })
    if (extracted.layout === 'fixed' && extracted.pages.ok) {
      // The guard narrows `extracted.pages` to the planned variant; passing `extracted` whole would
      // hand the writer the union again.
      const fixed = persistImportedFixedBook(source, {
        title: extracted.title,
        author: extracted.author,
        progression: extracted.progression,
        pages: extracted.pages,
      })
      return Response.json({
        ok: true,
        source,
        layout: 'fixed',
        pages: fixed.pages,
        pageBytes: fixed.bytes,
        direction: fixed.direction,
        noticeKey: extracted.pages.noticeKey,
        characters: extracted.content.length,
      })
    }
    const persisted = persistImportedBook(source, extracted)
    return Response.json({
      ok: true,
      source,
      chapters: persisted.chapters,
      sections: persisted.sections,
      direction: persisted.direction,
      skippedSections: extracted.skippedSections,
      characters: extracted.content.length,
    })
  }

  // A Markdown document is a document with a structure, not one long body: its own headings are its chapters, and the
  // headings inside those are its sections. Splitting here is what makes the reader's contents list and its chapter
  // navigation work for a pasted or imported document the way they already work for an EPUB.
  const split = splitMarkdownBook(body.content)
  const source = createSource({
    workspaceId,
    kind: 'markdown',
    title: body.title,
    url: body.url || null,
    content: body.content,
    priority,
  })
  const persisted = persistImportedBook(source, {
    title: body.title,
    author: null,
    chapters: split.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      content: chapter.content,
      sections: chapter.sections,
    })),
  })
  return Response.json({
    ok: true,
    source,
    chapters: persisted.chapters,
    sections: persisted.sections,
    direction: persisted.direction,
    characters: body.content.length,
  })
})
