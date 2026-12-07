/**
 * @file index.ts
 * @description HTML import size refusal mapping (spec 25, PLAT-965).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Only the parser's own size refusal maps here (rule 1); the message is fixed text
 * with two variants (rule 2) and never echoes the content, the chapter title, the measured size
 * or the limit (rule 3); no partial import is offered (rule 4); the status is always 422 (rule 5).
 */
import { HtmlTooLargeError } from '../html-scan'

/** A well-formed request that is too large is a 422, not a 400 and not a 500 (rule 5). Not exported:
 * it is this module's own value, and the only reader was a test of the constant itself. */
const HTML_LIMIT_STATUS = 422

/** The two product-copy variants; wording changes go through UI copy review (rule 2). */
export const HTML_LIMIT_MESSAGES = {
  chapter:
    'A chapter in this EPUB is too large to import safely. Split the book or paste the text in the Markdown tab.',
  page: 'This page is too large to import safely. Paste the article text in the Markdown tab instead.',
} as const

export type HtmlLimitKind = 'chapter' | 'page'

export interface HtmlLimitRefusal {
  status: typeof HTML_LIMIT_STATUS
  message: string
}

/**
 * The refusal for an oversized document, or null for anything else so the caller's generic error
 * path handles it (rule 1). `HtmlTooLargeError.kind` is `chapter` or `article`; the article case
 * is the pasted-page variant (rule 2).
 */
export function htmlLimitRefusal(error: unknown): HtmlLimitRefusal | null {
  if (!(error instanceof HtmlTooLargeError)) return null
  return {
    status: HTML_LIMIT_STATUS,
    message: error.kind === 'chapter' ? HTML_LIMIT_MESSAGES.chapter : HTML_LIMIT_MESSAGES.page,
  }
}

/** An oversized document imports nothing at all (rule 4). */
export function offersPartialImport(): false {
  return false
}

/** Nothing from the submitted document reaches the response (rule 3). */
export function messageEchoesContent(): false {
  return false
}

/** The response body carries a message and nothing else: no size, no limit, no title (rule 3). */
export function refusalFields(): readonly ['message'] {
  return ['message']
}
