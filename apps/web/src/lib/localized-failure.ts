/**
 * The load/write failure sentence in the person's language (lane S43).
 *
 * `loadFailureText` and `writeFailureText` build English from the core error taxonomy. A page that
 * speaks another language passes its translator here instead: the classification (`classifyError`)
 * is the same, only the words come from the `s4.el.failure.*` keys. The `what` argument is already
 * translated by the caller.
 */
import { classifyError } from '@learning-hub/core/errors'
import '../ui/lane-catalogs/subsets/src-lib--s4-english-leftovers'
import type { Translator } from '@learning-hub/core/i18n'
import { seatRefusalOf } from '@/lib/seat-refusal'

export function localizedFailureText(
  kind: 'load' | 'write',
  err: unknown,
  what: string,
  t: Translator['t'],
  remedy?: string,
): string {
  // A seat refusal is not a failure (#7592): it names whose data it is, and offers no recovery
  // because none exists for the caller.
  const seat = seatRefusalOf(err)
  if (seat !== null) {
    return seat === 'owner'
      ? t('s4.failure.seat.ownerOnly', { what })
      : t('s4.failure.seat.capability', { what })
  }
  const title = t(kind === 'load' ? 's4.el.failure.loadTitle' : 's4.el.failure.writeTitle', {
    what,
  })
  // A page that knows what it was loading passes its own sentence about what happens next. Only a
  // page that cannot tell falls back to the classified recovery line, which names no cause.
  return `${title} ${remedy ?? localizedRecovery(err, t)}`
}

/**
 * The recovery sentence alone, for a surface that already names the action in its own title
 * ("Search failed", "Cloud sync failed") and only needs to say what to do next. Built from the
 * classification, never from the error's own message.
 */
export function localizedRecovery(err: unknown, t: Translator['t']): string {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  const { code } = classifyError(err, { online })
  return t(`s4.el.failure.recovery.${code}`)
}
