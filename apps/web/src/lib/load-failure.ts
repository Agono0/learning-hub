/**
 * What to say when a load did not happen.
 *
 * The mirror of a failed write: a query that fails silently leaves the page showing
 * an empty list, a zero, or a skeleton forever, and the person concludes they have no
 * cards, no tasks, no history. `classifyError` owns the classification; this owns the
 * read-specific framing.
 */
import { classifyError } from '@learning-hub/core/errors'

export interface LoadFailureNotice {
  /** One sentence naming what did not load. */
  title: string
  /** What to do about it, from the shared classification. */
  description: string
  /** Whether retrying can plausibly fix it. */
  canRetry: boolean
  tone: 'danger'
}

/**
 * @param what the thing the page was loading, in the person's words ("your tasks")
 * @param online `navigator.onLine`; offline gets the offline wording, not a server error
 */
export function loadFailureNotice(
  err: unknown,
  opts: { what: string; online?: boolean } = { what: 'this page' },
): LoadFailureNotice {
  const classified = classifyError(err, { online: opts.online ?? true })
  return {
    title: `Couldn't load ${opts.what}.`,
    description: classified.recovery,
    canRetry: classified.canRetry,
    tone: 'danger',
  }
}
