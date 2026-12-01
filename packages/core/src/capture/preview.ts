/**
 * Preview, parse failure and bookmark fallback (spec 17.01, CLP-005).
 *
 * Today the extension never reads the page: it sends the URL and the server fetches it
 * (rule 1), so a page behind a login or a paywall is fetched as an anonymous visitor sees it and
 * the clip says so (rule 2). The ingest route caps an article at 5 MiB, which is the number a clip
 * hits first, so the message says over 5 MB (rule 3). Every click ends in exactly one visible
 * outcome (rule 6); a 422 or 413 is not retried on the second base, while a network error or a
 * 5xx is (rule 7). When the server cannot extract, the fallback is a bookmark from title and URL
 * (rule 9).
 *
 * Pure: the service worker passes the URL, the title and the reply in and shows what comes back.
 */

/** CLP-005 rule 3: the route cap a clip hits first, 5 MiB. */
export const CLIP_MAX_BYTES = 5 * 1024 * 1024

/** CLP-005 rule 1: the title is trimmed and cut to 300 characters. */
export const CLIP_TITLE_MAX = 300

export interface ReaderIngest {
  mode: 'url'
  url: string
  title?: string
}

/**
 * CLP-005 rule 1: a request for `POST /api/reading/ingest`, or null for a target that is not
 * http(s). No page text, selection or html is ever sent.
 */
export function readerIngestFor(url: string, title?: string): ReaderIngest | null {
  const trimmedUrl = url.trim()
  if (!/^https?:\/\//i.test(trimmedUrl)) return null
  const trimmedTitle = (title ?? '').trim()
  if (trimmedTitle === '') return { mode: 'url', url: trimmedUrl }
  return { mode: 'url', url: trimmedUrl, title: trimmedTitle.slice(0, CLIP_TITLE_MAX) }
}

export type ClipOutcome =
  | 'saved-to-reader'
  | 'bookmark-only'
  | 'not-saved-no-backend'
  | 'page-too-large'
  | 'could-not-read'
  | 'cannot-save-this-page'

const OUTCOME_TEMPLATES: Readonly<Record<ClipOutcome, string>> = {
  'saved-to-reader': 'capture.outcome.saved',
  'bookmark-only': 'capture.outcome.bookmarkOnly',
  'not-saved-no-backend': 'capture.outcome.noBackend',
  'page-too-large': 'capture.outcome.tooLarge',
  'could-not-read': 'capture.outcome.couldNotRead',
  'cannot-save-this-page': 'capture.outcome.cannotSave',
}

/** CLP-005 rule 6: one outcome per click, and every outcome has a message. */
export function outcomeMessage(outcome: ClipOutcome): { outcome: ClipOutcome; template: string } {
  return { outcome, template: OUTCOME_TEMPLATES[outcome] }
}

/** CLP-005 rule 2: the clip says what the server saw, not what the person saw. */
export function publicPageNote(): { template: 'capture.note.publicPage'; renderedPage: false } {
  return { template: 'capture.note.publicPage', renderedPage: false }
}

/** CLP-005 rule 3: the message names the 5 MB limit, not the scanner's 8 MB of characters. */
export function clipTooLarge(bytes: number): boolean {
  return bytes > CLIP_MAX_BYTES
}

/** CLP-005 rule 4 and 8: with no page text there is no real preview, so the preview is the pair. */
export function placeholderPreview(
  url: string,
  title: string | null,
): {
  title: string | null
  url: string
  fetchesOnServer: true
} {
  return { title: title === null ? null : title.trim(), url, fetchesOnServer: true }
}

/** CLP-005 rule 7: a validation or size refusal is final; a transport failure is retried. */
export function retriesOnSecondBase(status: number | 'network-error'): boolean {
  if (status === 'network-error') return true
  return status >= 500
}

/** CLP-005 rules 6 and 9: map the server reply to one outcome, with the bookmark fallback. */
export function outcomeForReply(
  status: number | 'network-error',
  hasTitle: boolean,
): { outcome: ClipOutcome; offerBookmark: boolean } {
  if (status === 'network-error') return { outcome: 'not-saved-no-backend', offerBookmark: false }
  if (status === 413) return { outcome: 'page-too-large', offerBookmark: false }
  if (status === 422) return { outcome: 'could-not-read', offerBookmark: hasTitle }
  if (status >= 500) return { outcome: 'not-saved-no-backend', offerBookmark: false }
  if (status >= 200 && status < 300) return { outcome: 'saved-to-reader', offerBookmark: false }
  return { outcome: 'could-not-read', offerBookmark: hasTitle }
}

/** CLP-005 acceptance: a target the extension cannot save says so in one message. */
export function cannotSaveThisPage(url: string): { outcome: ClipOutcome; template: string } {
  return readerIngestFor(url) === null
    ? outcomeMessage('cannot-save-this-page')
    : outcomeMessage('saved-to-reader')
}
