/**
 * Stable machine codes for a reading or highlight failure.
 *
 * Every error response from the reading handlers carries `{ error, code }`: `error` stays the
 * human sentence (logs, and any client that reads only the message), `code` is one of these so
 * a client can say exactly what failed instead of guessing from the HTTP status. The set is
 * closed on purpose: the client maps each code to a catalog key (`reading-errors.ts`), and a
 * code with no key falls back to its status sentence, then to the server's text.
 *
 * This file imports nothing, so the client may read it.
 */
export const READING_ERROR_CODES = [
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
  'card_exists',
  'no_sq3r_session',
  'restore_window_closed',
  'restore_not_found',
  'restore_source_gone',
  'restore_duplicate',
] as const

export type ReadingErrorCode = (typeof READING_ERROR_CODES)[number]

export function isReadingErrorCode(value: unknown): value is ReadingErrorCode {
  return typeof value === 'string' && (READING_ERROR_CODES as readonly string[]).includes(value)
}
