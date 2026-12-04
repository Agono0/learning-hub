/**
 * A reading call that failed, said in the reader's language.
 *
 * The server's message is English and reaches the client unchanged, so the panel asks for a catalog key
 * built from what the failure is (the HTTP status, or no answer at all) and only falls back to the
 * server's own sentence when there is no key for it. The status stays distinguishable: a 413 and a 422
 * are different sentences. The server's text and status are kept for the developer case through
 * `readingErrorDetail`, which the panel puts in a data attribute instead of the visible text.
 */
import { HubApiError } from '@/lib/transport'

type Translate = (key: string, params?: Record<string, string | number>) => string

/** The catalog key for a failure, or null when this status has no key of its own. */
export function readingErrorKey(error: unknown): string | null {
  if (error instanceof HubApiError) {
    const status = error.status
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
  // A thrown TypeError from fetch is a request that never got an answer.
  if (error instanceof TypeError) return 'l6.rcopy.err.network'
  return null
}

/**
 * The sentence to show: the translated key, else the server's text, else the caller's own fallback key
 * (the specific "could not finish" sentence), so the box is never empty.
 */
export function readingErrorMessage(error: unknown, t: Translate, fallbackKey: string): string {
  const key = readingErrorKey(error)
  if (key !== null) return t(key)
  const raw = error instanceof Error ? error.message.trim() : ''
  return raw !== '' ? raw : t(fallbackKey)
}

/** The server's detail for the developer case: status, code and the English message, never shown as the sentence. */
export function readingErrorDetail(error: unknown): string | undefined {
  if (error instanceof HubApiError) {
    return [`${error.status}`, error.code, error.message].filter(Boolean).join(' ')
  }
  return error instanceof Error ? error.message : undefined
}
