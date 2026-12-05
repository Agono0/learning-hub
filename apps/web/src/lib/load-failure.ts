/**
 * What to say when a load did not happen.
 *
 * The mirror of a failed write: a query that fails silently leaves the page showing
 * an empty list, a zero, or a skeleton forever, and the person concludes they have no
 * cards, no tasks, no history. `classifyError` owns the classification; this owns the
 * read-specific framing.
 */
import { classifyError } from '@learning-hub/core/errors'
import { englishWhat, localizedFailureWords } from '@/lib/failure-words'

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
  const online = opts.online ?? true
  const words = localizedFailureWords('load', err, opts.what, online)
  if (words) {
    return {
      title: words.title,
      description: words.recovery,
      canRetry: words.canRetry,
      tone: 'danger',
    }
  }
  const classified = classifyError(err, { online })
  return {
    title: `Couldn't load ${englishWhat(opts.what)}.`,
    description: classified.recovery,
    canRetry: classified.canRetry,
    tone: 'danger',
  }
}

/**
 * One fixed sentence for a load that failed, for surfaces that keep their error as a string.
 * Built from the classification, never from the error's own message.
 */
export function loadFailureText(err: unknown, what: string): string {
  const notice = loadFailureNotice(err, {
    what,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })
  return `${notice.title} ${notice.description}`
}
