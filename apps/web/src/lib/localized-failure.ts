/**
 * The load/write failure sentence in the person's language (lane S43).
 *
 * `loadFailureText` and `writeFailureText` build English from the core error taxonomy. A page that
 * speaks another language passes its translator here instead: the classification (`classifyError`)
 * is the same, only the words come from the `s4.el.failure.*` keys. The `what` argument is already
 * translated by the caller.
 */
import { classifyError } from '@learning-hub/core/errors'
import type { Translator } from '@learning-hub/core/i18n'

export function localizedFailureText(
  kind: 'load' | 'write',
  err: unknown,
  what: string,
  t: Translator['t'],
): string {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  const { code } = classifyError(err, { online })
  const title = t(kind === 'load' ? 's4.el.failure.loadTitle' : 's4.el.failure.writeTitle', {
    what,
  })
  return `${title} ${t(`s4.el.failure.recovery.${code}`)}`
}
