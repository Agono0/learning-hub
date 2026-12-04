import { HtmlTooLargeError } from '@learning-hub/core/html-scan'
import { htmlLimitError } from '@/lib/html-limit'
import type { ApiError } from '@/lib/api'

/**
 * `htmlLimitError` with the machine code the reading client reads: a chapter that is too large and
 * a page that is too large are both 422, and this is what lets the client tell them apart.
 * Returns null for any other error, exactly as `htmlLimitError` does.
 */
export function codedHtmlLimit(err: unknown): ApiError | null {
  const refusal = htmlLimitError(err)
  if (!refusal) return null
  refusal.code =
    err instanceof HtmlTooLargeError && err.kind === 'chapter'
      ? 'chapter_too_large'
      : 'page_too_large'
  return refusal
}
