/**
 * What to say when a load did not happen.
 *
 * The mirror of a failed write: a query that fails silently leaves the page showing
 * an empty list, a zero, or a skeleton forever, and the person concludes they have no
 * cards, no tasks, no history. `classifyError` owns the classification; this owns the
 * read-specific framing.
 */
import { classifyError } from '@learning-hub/core/errors'
import '../ui/lane-catalogs/subsets/src-lib--s4-english-leftovers'
import { englishWhat, isCatalogKey, localizedFailureWords } from '@/lib/failure-words'
import { en as enS4EnglishLeftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { localizedRecovery } from '@/lib/localized-failure'
import { seatRefusalOf } from '@/lib/seat-refusal'
import type { Translator } from '@learning-hub/core/i18n'

export interface LoadFailureNotice {
  /** One sentence naming what did not load. */
  title: string
  /** What to do about it, from the shared classification. */
  description: string
  /** Whether retrying can plausibly fix it. */
  canRetry: boolean
  tone: 'danger' | 'neutral'
}

/**
 * @param what the thing the page was loading, in the person's words ("your tasks")
 * @param online `navigator.onLine`; offline gets the offline wording, not a server error
 */
export function loadFailureNotice(
  err: unknown,
  opts: { what: string; online?: boolean; t?: Translator['t'] } = { what: 'this page' },
): LoadFailureNotice {
  const online = opts.online ?? true
  // A seat refusal is not a failure (#7592): no retry, no danger tone, and the sentence names whose
  // data it is. The caller's `what` goes in as it was given, like the other branches.
  const seat = seatRefusalOf(err)
  if (seat !== null) {
    const noun = opts.t && isCatalogKey(opts.what) ? opts.t(opts.what) : englishWhat(opts.what)
    // The English frame comes from the lane this module already carries, the same way the nouns
    // come from `englishWhat`: no translator means English, not a dotted key. The keys are written
    // out at the call sites rather than built from `seatRefusalKey`, because a key built from a
    // variable is invisible to the scans that keep the catalogs honest.
    const frame =
      (enS4EnglishLeftovers as Record<string, string>)[
        seat === 'owner' ? 's4.failure.seat.ownerOnly' : 's4.failure.seat.capability'
      ] ?? ''
    return {
      title: opts.t
        ? seat === 'owner'
          ? opts.t('s4.failure.seat.ownerOnly', { what: noun })
          : opts.t('s4.failure.seat.capability', { what: noun })
        : frame.replace('{what}', noun),
      description: '',
      canRetry: false,
      tone: 'neutral',
    }
  }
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
  // A caller that has a translator hands it over and gets the frame and the
  // recovery in the reader's language: the two sentences that are the same for
  // every surface, and the ones that stayed English on 25 mounts. The `what`
  // noun is the caller's, already translated or not - see the note in
  // failure-words.ts about raw nouns, and the PR that moves them to keys.
  if (opts.t) {
    // The noun is a catalog key since #3571 moved the nouns out of the screens, so it is resolved
    // here before it goes into the frame: the Arabic path already did that through
    // `localizedFailureWords`, and English was left handing the key to the reader - "Couldn't load
    // failure.what.highlights." A caller that still passes a plain noun gets it unchanged.
    const noun = isCatalogKey(opts.what) ? opts.t(opts.what) : opts.what
    return {
      title: opts.t('s4.el.failure.loadTitle', { what: noun }),
      description: localizedRecovery(err, opts.t),
      canRetry: classified.canRetry,
      tone: 'danger',
    }
  }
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
