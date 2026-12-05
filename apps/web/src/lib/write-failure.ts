/**
 * What to say when a save did not land.
 *
 * A write that fails silently is worse than one that fails loudly: the person
 * believes their work is stored and stops carrying it. Every write path reports
 * through this helper so the words, the tone and the retry affordance match
 * (`classifyError` owns the classification; this owns the write-specific framing).
 */
import { classifyError } from '@learning-hub/core/errors'

export interface WriteFailureNotice {
  /** One sentence naming what did not save. */
  title: string
  /** What to do about it, from the shared classification. */
  description: string
  /** Whether a retry can plausibly fix it. */
  canRetry: boolean
  tone: 'danger'
}

/**
 * @param what the thing the person was saving, in their words ("your grade", "this reflection")
 * @param online `navigator.onLine`; offline gets the offline wording, not a server error
 */
export function writeFailureNotice(
  err: unknown,
  opts: { what: string; online?: boolean } = { what: 'your work' },
): WriteFailureNotice {
  const classified = classifyError(err, { online: opts.online ?? true })
  return {
    title: `Couldn't save ${opts.what}.`,
    description: classified.recovery,
    canRetry: classified.canRetry,
    tone: 'danger',
  }
}

/** Fired on `window` when a write reports that it did not land. */
export const WRITE_FAILED_EVENT = 'lh:write-failed'

export interface WriteFailedDetail {
  notice: WriteFailureNotice
}

/**
 * Report a write that did not land, from anywhere: a mutation's `onError`, or a
 * caught `await apiSend(...)`. The toast host listens for {@link WRITE_FAILED_EVENT}
 * and shows the notice, so a page needs no toast context of its own to be honest
 * about a failure.
 *
 * @param what the thing the person was saving, in their words ("your deck")
 */
export function reportWriteFailure(err: unknown, what: string): WriteFailureNotice {
  const notice = writeFailureNotice(err, {
    what,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<WriteFailedDetail>(WRITE_FAILED_EVENT, { detail: { notice } }),
    )
  }
  return notice
}

/**
 * One fixed sentence for an action that did not land, for surfaces that keep their error as a
 * string. It is built from the classification, never from the error's own message, which can be
 * a server error body or a transport detail.
 */
export function writeFailureText(err: unknown, what: string): string {
  const notice = writeFailureNotice(err, {
    what,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })
  return `${notice.title} ${notice.description}`
}

/**
 * What to say when a read did not land.
 *
 * A failed load is not a failed save. Reporting a load failure through the write helper tells the
 * person their change did not save when nothing was changed, which is alarming, specific and
 * false. This owns the read-specific framing; `classifyError` still owns the recovery sentence.
 *
 * @param what the thing that could not be loaded, in their words ("page", "print view")
 */
export function loadFailureText(err: unknown, what: string): string {
  const classified = classifyError(err, {
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })
  return `Couldn't load ${what}. Nothing was changed. ${classified.recovery}`
}

/**
 * The recovery sentence alone, for a surface that names the action itself ("the invoice could not
 * be downloaded") and only needs what to do next. Never the error's own message.
 */
export function failureRecovery(err: unknown): string {
  return classifyError(err, {
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  }).recovery
}
