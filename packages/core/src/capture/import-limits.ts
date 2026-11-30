/**
 * Import size limits and what a refusal says and leaves behind (spec 17/69
 * HLM-001, HLM-003).
 *
 * AS-BUILT: `html-scan.ts` already owns the character caps and `HtmlTooLargeError`,
 * and the ingest route already maps them to a fixed 422. This module adds the
 * pieces that were missing: the byte caps in one place, one classifier that
 * decides refuse or accept from sizes alone, ONE error body shape for every
 * refusal (the fetch failure used a different shape), the privacy-safe event, and
 * the EPUB chapter listing that lets a reader import everything except the big
 * chapter. All pure, no I/O.
 */
import { MAX_ARTICLE_HTML_CHARS, MAX_CHAPTER_HTML_CHARS } from '../html-scan'

/** URL fetch cap in bytes (HLM-001 rule 1). */
export const MAX_ARTICLE_BYTES = 5_242_880
export const URL_FETCH_TIMEOUT_MS = 20_000
/** EPUB upload cap, in base64 characters. */
export const MAX_EPUB_BASE64 = 52_428_800
export const MAX_YOUTUBE_PAGE_BYTES = 5_242_880
export const MAX_YOUTUBE_CAPTION_BYTES = 2_097_152
/** A fetched page with less readable text than this is JavaScript-gated or paywalled (rule 5). */
export const MIN_READABLE_CHARS = 40

export type RefusalReason = 'too_large' | 'too_little_text' | 'bytes_cap'
export type ImportKind = 'article' | 'chapter'

/** The one refusal body every import path returns (HLM-001 rule 6). */
export interface RefusalBody {
  ok: false
  error: string
  /** Stable machine reason so the UI can pick the next step without parsing text. */
  reason: RefusalReason
  /** Refusals are never retryable (RTY-001): the screen shows no Retry button. */
  retryable: false
  status: 413 | 422
}

/** Fixed texts. They never echo a title, a URL, a size or a limit (rules 3 and 7). */
export const REFUSAL_TEXT = {
  chapter:
    'A chapter in this EPUB is too large to import safely. Split the book or paste the text in the Markdown tab.',
  article:
    'This page is too large to import safely. Paste the article text in the Markdown tab instead.',
  bytes: 'The page is too large to import (5MB limit)',
  littleText:
    'Page returned too little readable article text (JavaScript-gated or paywalled). Paste the article text in the Markdown tab instead.',
} as const

function refusal(reason: RefusalReason, error: string, status: 413 | 422): RefusalBody {
  return { ok: false, error, reason, retryable: false, status }
}

export interface ImportMeasure {
  kind: ImportKind
  /** Bytes received. Only URL mode has this before decoding. */
  bytes?: number
  /** UTF-16 length of the HTML (what `html.length` returns). */
  htmlChars?: number
  /** Readable article text length after extraction, when known. */
  readableChars?: number
}

/**
 * Decide whether an import is refused. Order is fixed: bytes first (URL mode hits
 * 5 MB long before the character cap), then the character cap, then too little
 * readable text. Exactly at a limit passes (rule 2). Returns null to accept.
 */
export function classifyImport(m: ImportMeasure): RefusalBody | null {
  if (m.bytes != null && m.bytes > MAX_ARTICLE_BYTES)
    return refusal('bytes_cap', REFUSAL_TEXT.bytes, 413)
  if (m.htmlChars != null) {
    const limit = m.kind === 'chapter' ? MAX_CHAPTER_HTML_CHARS : MAX_ARTICLE_HTML_CHARS
    if (m.htmlChars > limit)
      return refusal(
        'too_large',
        m.kind === 'chapter' ? REFUSAL_TEXT.chapter : REFUSAL_TEXT.article,
        422,
      )
  }
  if (m.readableChars != null && m.readableChars < MIN_READABLE_CHARS)
    return refusal('too_little_text', REFUSAL_TEXT.littleText, 422)
  return null
}

/** The refusal event (HLM-003 rule 7). It carries no URL and no title, by construction. */
export interface ImportRefusedEvent {
  type: 'reading.import_refused'
  kind: ImportKind
  reason: RefusalReason
}

export function refusalEvent(kind: ImportKind, body: RefusalBody): ImportRefusedEvent {
  return { type: 'reading.import_refused', kind, reason: body.reason }
}

/** A fetch failure in the same body shape as a size refusal (rule 6 gap closed). */
export function fetchFailureBody(): { ok: false; error: string; retryable: true; status: 502 } {
  return {
    ok: false,
    error: 'The page could not be fetched. Check the link or try again in a moment.',
    retryable: true,
    status: 502,
  }
}

// ─── EPUB chapter listing (HLM-003 rule 4) ──────────────────────────────────

export interface ChapterSize {
  index: number
  title: string
  /** UTF-16 length of the chapter HTML. */
  htmlChars: number
}

export interface ChapterChoice {
  index: number
  title: string
  /** Estimated size in KB, rounded up. It is an estimate: chars are not bytes. */
  estimateKb: number
  tooLarge: boolean
}

/**
 * List chapters with an estimated size and which ones the importer would refuse,
 * so the reader can import all but the large one. Sizes are labelled estimates
 * because UTF-16 length is not bytes on disk.
 */
export function listChapterChoices(chapters: readonly ChapterSize[]): {
  choices: ChapterChoice[]
  importable: number[]
  refused: number[]
} {
  const choices = chapters.map((c) => ({
    index: c.index,
    title: c.title,
    estimateKb: Math.ceil(c.htmlChars / 1024),
    tooLarge: c.htmlChars > MAX_CHAPTER_HTML_CHARS,
  }))
  return {
    choices,
    importable: choices.filter((c) => !c.tooLarge).map((c) => c.index),
    refused: choices.filter((c) => c.tooLarge).map((c) => c.index),
  }
}

/** True when an HTTP status from a refusal must never be retried (RTY-001). */
export function isRefusalStatus(status: number): boolean {
  return status === 413 || status === 422
}
