/**
 * What a reading failure says, chosen from the most exact thing the server told us.
 *
 * Two layers, because the app learns about a failure two ways. A panel that calls the transport and
 * catches a `HubApiError` passes the error; a panel that holds a `Response` reads `{ error, code }`
 * off it with {@link readReadingFailure} and passes that. Both end at the same order: the machine
 * code's sentence, then the HTTP status's sentence, then the server's own text, then a generic line.
 *
 * The reading handlers answer a failure with `{ error, code }` (`error` is the English sentence for
 * logs, `code` a stable machine code from `server/handlers/reading/_codes`). A handler with no code,
 * or a code this client does not know, therefore reads exactly as it did before codes existed, and a
 * client that reads only `error` is not affected.
 */
import { HubApiError } from '@/lib/transport'

type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * The codes this client has a sentence for. It mirrors `READING_ERROR_CODES` in the handlers' `_codes`
 * (a test holds the two equal), kept here so the client bundle never imports server code.
 */
const KNOWN_CODES: ReadonlySet<string> = new Set([
  'not_found',
  'source_not_found',
  'source_or_card_not_found',
  'card_not_found',
  'deck_not_found',
  'not_a_book',
  'page_not_found',
  'invalid_id',
  'invalid_page',
  'invalid_query',
  'invalid_snooze',
  'id_required',
  'source_id_required',
  'file_required',
  'unsupported_file_type',
  'malformed_form',
  'empty_text_file',
  'invalid_epub',
  'invalid_youtube_url',
  'file_too_large',
  'page_too_large',
  'chapter_too_large',
  'fetch_too_large',
  'fetch_blocked',
  'fetch_failed',
  'no_readable_text',
  'captions_unavailable',
  'captions_empty',
  'token_empty',
  'no_sq3r_session',
  'card_exists',
  'restore_window_closed',
  'restore_not_found',
  'restore_source_gone',
  'restore_duplicate',
])

const CODE_PREFIX = 's5.reading-callers.error.'

/**
 * Every catalog key this module can ask for, written out as literals.
 *
 * The sentences are picked by machine code and HTTP status, so the key is built at the call site
 * (`${CODE_PREFIX}code.${code}`) and no `t('...')` call in the tree ever names it. The surface
 * catalog generator only sees literal keys, so the reading surface's subset carried none of these:
 * every failure painted its own dotted key, in English too, because the fallback chain ends at the
 * key. The map is the shape the generator reads (a binding whose name says KEY), and the lookups
 * below go through it so the two cannot drift.
 */
const READING_ERROR_KEY = {
  default: 's5.reading-callers.error.default',
  s400: 's5.reading-callers.error.status.400',
  s404: 's5.reading-callers.error.status.404',
  s409: 's5.reading-callers.error.status.409',
  s410: 's5.reading-callers.error.status.410',
  s413: 's5.reading-callers.error.status.413',
  s422: 's5.reading-callers.error.status.422',
  s502: 's5.reading-callers.error.status.502',
  not_found: 's5.reading-callers.error.code.not_found',
  source_not_found: 's5.reading-callers.error.code.source_not_found',
  source_or_card_not_found: 's5.reading-callers.error.code.source_or_card_not_found',
  card_not_found: 's5.reading-callers.error.code.card_not_found',
  deck_not_found: 's5.reading-callers.error.code.deck_not_found',
  not_a_book: 's5.reading-callers.error.code.not_a_book',
  page_not_found: 's5.reading-callers.error.code.page_not_found',
  invalid_id: 's5.reading-callers.error.code.invalid_id',
  invalid_page: 's5.reading-callers.error.code.invalid_page',
  invalid_query: 's5.reading-callers.error.code.invalid_query',
  invalid_snooze: 's5.reading-callers.error.code.invalid_snooze',
  id_required: 's5.reading-callers.error.code.id_required',
  source_id_required: 's5.reading-callers.error.code.source_id_required',
  file_required: 's5.reading-callers.error.code.file_required',
  unsupported_file_type: 's5.reading-callers.error.code.unsupported_file_type',
  malformed_form: 's5.reading-callers.error.code.malformed_form',
  empty_text_file: 's5.reading-callers.error.code.empty_text_file',
  invalid_epub: 's5.reading-callers.error.code.invalid_epub',
  invalid_youtube_url: 's5.reading-callers.error.code.invalid_youtube_url',
  file_too_large: 's5.reading-callers.error.code.file_too_large',
  page_too_large: 's5.reading-callers.error.code.page_too_large',
  chapter_too_large: 's5.reading-callers.error.code.chapter_too_large',
  fetch_too_large: 's5.reading-callers.error.code.fetch_too_large',
  fetch_blocked: 's5.reading-callers.error.code.fetch_blocked',
  fetch_failed: 's5.reading-callers.error.code.fetch_failed',
  no_readable_text: 's5.reading-callers.error.code.no_readable_text',
  captions_unavailable: 's5.reading-callers.error.code.captions_unavailable',
  captions_empty: 's5.reading-callers.error.code.captions_empty',
  token_empty: 's5.reading-callers.error.code.token_empty',
  card_exists: 's5.reading-callers.error.code.card_exists',
  no_sq3r_session: 's5.reading-callers.error.code.no_sq3r_session',
  restore_window_closed: 's5.reading-callers.error.code.restore_window_closed',
  restore_not_found: 's5.reading-callers.error.code.restore_not_found',
  restore_source_gone: 's5.reading-callers.error.code.restore_source_gone',
  restore_duplicate: 's5.reading-callers.error.code.restore_duplicate',
} as const

export const READING_ERROR_KNOWN_CODES = KNOWN_CODES

export const READING_ERROR_DEFAULT_KEY: string = READING_ERROR_KEY.default

/** The key for a machine code, or null when this client has no sentence for it. */
export function readingCodeKey(code: string): string {
  const named = (READING_ERROR_KEY as Readonly<Record<string, string>>)[code]
  return named ?? `${CODE_PREFIX}code.${code}`
}

/** A failure read off a response, or built from a caught error. */
export type ReadingFailure = {
  status?: number
  code?: unknown
  message?: string | null
  /** The numbers the sentence names, when the server sent them (#3946). */
  params?: Readonly<Record<string, string | number>>
}

/**
 * The sentence a panel that catches transport errors asks for. The status keys are the ones the
 * panels already carried, so a failure with no code reads exactly as before.
 */
function statusKey(status: number): string | null {
  if (status === 400) return 'l6.rcopy.err.badRequest'
  if (status === 401 || status === 403) return 'l6.rcopy.err.auth'
  if (status === 404) return 'l6.rcopy.err.notFound'
  if (status === 409) return 'l6.rcopy.err.conflict'
  if (status === 410) return 'l6.rcopy.err.gone'
  if (status === 413) return 'l6.rcopy.err.tooLarge'
  if (status === 422) return 'l6.rcopy.err.unprocessable'
  if (status === 429) return 'l6.rcopy.err.rateLimited'
  if (status >= 500) return 'l6.rcopy.err.server'
  return null
}

/**
 * The statuses a failure read off a response has a sentence for. These are the handlers' own keys,
 * so the two 422s (a chapter and a page) differ by code and a status with no code still reads.
 */
const RESPONSE_STATUS_KEYS: Readonly<Record<number, string>> = {
  400: READING_ERROR_KEY.s400,
  404: READING_ERROR_KEY.s404,
  409: READING_ERROR_KEY.s409,
  410: READING_ERROR_KEY.s410,
  413: READING_ERROR_KEY.s413,
  422: READING_ERROR_KEY.s422,
  502: READING_ERROR_KEY.s502,
}

/** The catalog key for a failure, or null when only the server's own text is left to show. */
export function readingErrorKey(input: unknown): string | null {
  if (input instanceof HubApiError) {
    if (typeof input.code === 'string' && KNOWN_CODES.has(input.code))
      return readingCodeKey(input.code)
    return statusKey(input.status)
  }
  // A thrown TypeError from fetch is a request that never got an answer.
  if (input instanceof TypeError) return 'l6.rcopy.err.network'
  if (input && typeof input === 'object') {
    const failure = input as ReadingFailure
    if (typeof failure.code === 'string' && KNOWN_CODES.has(failure.code))
      return readingCodeKey(failure.code)
    const byStatus = failure.status === undefined ? undefined : RESPONSE_STATUS_KEYS[failure.status]
    return byStatus ?? null
  }
  return null
}

/**
 * The values a sentence names, read off whichever layer carried them: the error detail on a caught
 * `HubApiError`, or the params on a failure already read off a response.
 */
function failureParams(input: unknown): Readonly<Record<string, string | number>> | undefined {
  const raw =
    input instanceof HubApiError
      ? (input.detail as { params?: unknown } | undefined)?.params
      : (input as { params?: unknown } | null)?.params
  if (!raw || typeof raw !== 'object') return undefined
  return raw as Readonly<Record<string, string | number>>
}

/**
 * A sentence with a placeholder and no value behind it would print `{mb}` at the reader, so a
 * translation that still holds one is treated as no sentence at all and the next fallback answers.
 */
function filled(text: string): boolean {
  return !/\{[a-zA-Z][a-zA-Z0-9]*\}/.test(text)
}

/**
 * The sentence to show: the code's or status's key, else the server's text, else the caller's own
 * fallback key (the specific "could not finish" sentence), so the box is never empty.
 */
export function readingErrorMessage(error: unknown, t: Translate, fallbackKey: string): string {
  const key = readingErrorKey(error)
  if (key !== null) {
    const text = t(key, failureParams(error))
    if (filled(text)) return text
  }
  const raw = error instanceof Error ? error.message.trim() : ''
  return raw !== '' ? raw : t(fallbackKey)
}

/** The same sentence for a failure read off a response, with a generic line as the last resort. */
export function readingErrorText(t: Translate, failure: ReadingFailure): string {
  const key = readingErrorKey(failure)
  if (key !== null) {
    const text = t(key, failureParams(failure))
    if (filled(text)) return text
  }
  const message = failure.message?.trim()
  return message ? message : t(READING_ERROR_DEFAULT_KEY)
}

/** Reads `{ error, code }` off a failed reading response without trusting its shape. */
export async function readReadingFailure(response: Response): Promise<ReadingFailure> {
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  const detail =
    record.detail && typeof record.detail === 'object'
      ? (record.detail as Record<string, unknown>)
      : null
  const params =
    detail?.params && typeof detail.params === 'object'
      ? (detail.params as Record<string, string | number>)
      : undefined
  return {
    status: response.status,
    code: record.code,
    message: typeof record.error === 'string' ? record.error : null,
    ...(params ? { params } : {}),
  }
}

/** The server's detail for the developer case: status, code and the English message, never shown as the sentence. */
export function readingErrorDetail(error: unknown): string | undefined {
  if (error instanceof HubApiError) {
    return [`${error.status}`, error.code, error.message].filter(Boolean).join(' ')
  }
  return error instanceof Error ? error.message : undefined
}
