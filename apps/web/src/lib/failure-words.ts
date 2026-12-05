/**
 * The words of a load or write failure, in the reader's language, or English whole.
 *
 * `loadFailureNotice`, `writeFailureNotice` and the text helpers are called from code with no
 * translator (a mutation's `onError`, a toast, a string kept in state). They build English from the
 * core error taxonomy. This is the one branch that lets them speak another language without ever
 * producing a sentence in two scripts:
 *
 * - `what` is a catalog key (`weekly.what.review`) that resolves in the reader's language: the frame
 *   (`s4.el.failure.*`), the noun and the recovery sentence all come from that language.
 * - `what` is a raw English string, or a key that does not resolve in the reader's language: the
 *   existing all-English sentence, exactly as before. A frame in Arabic around an English noun is
 *   worse than the English sentence, so it is never built.
 *
 * Call sites move from the second case to the first one at a time, by passing a key.
 */
import { classifyError } from '@learning-hub/core/errors'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n'
import { currentLocale } from '@/lib/format'

/** A catalog key: lowercase segments joined by dots, no spaces. An English phrase never matches. */
const KEY_SHAPE = /^[a-z0-9][a-z0-9_-]*(\.[A-Za-z0-9_-]+)+$/

export function isCatalogKey(what: string): boolean {
  return KEY_SHAPE.test(what)
}

/**
 * The language to speak, or English when there is no store to ask. A failure can be reported from a
 * context with no `window.localStorage` (server render, a test's stand-in window); reading the
 * setting there would record a storage failure of its own, so it is not read.
 */
function failureLocale(): string {
  if (typeof window === 'undefined' || !window.localStorage) return 'en'
  return currentLocale()
}

export interface FailureWords {
  /** "Couldn't load {what}." in one language. */
  title: string
  /** What to do next, from the classification. */
  recovery: string
  canRetry: boolean
  /** True when the words came from a non-English catalog. */
  localized: boolean
}

/**
 * @param what an English noun phrase, or a catalog key for one
 * @returns the words, or null for English with a raw `what` (the caller keeps its own sentence)
 */
export function localizedFailureWords(
  kind: 'load' | 'write',
  err: unknown,
  what: string,
  online: boolean,
  locale: string = failureLocale(),
): FailureWords | null {
  if (!isCatalogKey(what)) return null
  const base = locale.split('-')[0]!.toLowerCase()
  if (base === 'en') return null
  const classified = classifyError(err, { online })
  const frameKey = kind === 'load' ? 's4.el.failure.loadTitle' : 's4.el.failure.writeTitle'
  const recoveryKey = `s4.el.failure.recovery.${classified.code}`
  // Every piece must be in THIS language's own catalog. `t()` falls back to English and then to the
  // key, which is exactly the mixed sentence this module exists to avoid.
  const own = CATALOGS[base]
  if (
    !own ||
    own[what] === undefined ||
    own[frameKey] === undefined ||
    own[recoveryKey] === undefined
  ) {
    return null
  }
  const t = createTranslator(locale)
  return {
    title: t.t(frameKey, { what: t.t(what) }),
    recovery: t.t(recoveryKey),
    canRetry: classified.canRetry,
    localized: true,
  }
}

/** The English noun for a key, so the all-English sentence stays whole when a key is passed. */
export function englishWhat(what: string): string {
  if (!isCatalogKey(what)) return what
  const resolved = createTranslator('en').t(what)
  return resolved === what ? what : resolved
}
