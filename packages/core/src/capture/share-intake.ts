/**
 * Share target intake and failed-share recovery (spec 17.3 / 17.40 SNB-001, SNB-003, SNB-006).
 *
 * Pure. The installed app receives a share as `title`, `text` and `url` query values (the Web Share
 * Target contract). Android browsers often put the link inside `text` and leave `url` empty, so the
 * link is looked for in both. The result is a capture body for the existing quick capture route,
 * with limits that match the real routes, and a fixed failure reason when saving does not work.
 */
import { SHARE_MAX_TITLE } from './share-payload'
import { normalizeCaptureUrl } from './url-normalize'

/** Longest shared text kept, in characters. Longer text is cut and flagged, never dropped. */
export const SHARE_INTAKE_MAX_TEXT = 20_000
/** Article text limit of the ingest route, in bytes (spec 17.40 SNB-006 rule 5). */
export const SHARE_ARTICLE_MAX_BYTES = 5_242_880

export interface ShareParams {
  title?: string | null
  text?: string | null
  url?: string | null
}

export interface ShareCapture {
  text: string
  sourceUrl: string | null
  sourceTitle: string | null
  tags: string[]
  /** True when the shared text was longer than {@link SHARE_INTAKE_MAX_TEXT} and was cut. */
  truncated: boolean
}

export type ShareIntake =
  { ok: true; capture: ShareCapture } | { ok: false; reason: 'empty' | 'blocked_url' }

const URL_IN_TEXT = /https?:\/\/[^\s<>"')\]]+/i

/** First http or https link inside a block of text, trailing punctuation removed. */
export function findLinkInText(text: string): string | null {
  const m = URL_IN_TEXT.exec(text)
  if (!m) return null
  return m[0].replace(/[.,;:!?]+$/, '')
}

/**
 * Turns share target values into one capture. A scheme that must not be opened (`javascript:`,
 * `data:`, `file:`) in the `url` value gives `blocked_url`; nothing is captured.
 */
export function parseShare(params: ShareParams): ShareIntake {
  const title = (params.title ?? '').trim().slice(0, SHARE_MAX_TITLE)
  const rawText = (params.text ?? '').trim()
  const rawUrl = (params.url ?? '').trim()

  let sourceUrl: string | null = null
  if (rawUrl) {
    sourceUrl = normalizeCaptureUrl(rawUrl)
    if (!sourceUrl) return { ok: false, reason: 'blocked_url' }
  } else {
    const found = findLinkInText(rawText)
    sourceUrl = found ? normalizeCaptureUrl(found) : null
  }

  // A text that is only the link adds nothing beside the link itself.
  let body = rawText
  if (sourceUrl && rawText && findLinkInText(rawText) !== null) {
    const stripped = rawText.replace(URL_IN_TEXT, '').trim()
    if (stripped === '' || stripped === title) body = ''
  }
  if (!body && sourceUrl) body = title || sourceUrl
  if (!body && title) body = title
  if (!body) return { ok: false, reason: 'empty' }

  const truncated = body.length > SHARE_INTAKE_MAX_TEXT
  return {
    ok: true,
    capture: {
      text: truncated ? body.slice(0, SHARE_INTAKE_MAX_TEXT) : body,
      sourceUrl,
      sourceTitle: title || null,
      tags: ['shared'],
      truncated,
    },
  }
}

/** Fixed reasons a shared item can fail to land. */
export const SHARE_FAILURE_REASONS = [
  'too_large',
  'unsupported_type',
  'offline',
  'server_error',
  'blocked_url',
] as const
export type ShareFailureReason = (typeof SHARE_FAILURE_REASONS)[number]

/** Maps a fetch failure or an HTTP status to a share failure reason. */
export function classifyShareFailure(input: {
  status?: number
  offline?: boolean
}): ShareFailureReason {
  if (input.offline) return 'offline'
  const s = input.status ?? 0
  if (s === 413) return 'too_large'
  if (s === 415) return 'unsupported_type'
  return 'server_error'
}

/** Reasons a retry can fix. A too large, unsupported or blocked item is never retried by itself. */
export function isRetryableShareFailure(reason: ShareFailureReason): boolean {
  return reason === 'offline' || reason === 'server_error'
}

/** Automatic retries before the item waits for the user (spec rule 6). */
export const SHARE_AUTO_RETRIES = 2

/** The badge text for the failed count, capped at '9+'. */
export function failedBadge(count: number): string {
  if (count <= 0) return ''
  return count > 9 ? '9+' : String(count)
}
