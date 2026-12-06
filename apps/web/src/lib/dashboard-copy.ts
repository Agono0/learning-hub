/**
 * Localized copy for the Today dashboard. The English text stays at each call site as the
 * fallback (so a key that is missing from a catalog still renders), and every other language
 * comes from the `dash.*` lane keys. `bidi` wraps user content (titles, names, quotes) in
 * first-strong isolates so an English title inside Arabic chrome cannot reorder the sentence.
 */
import { type createTranslator, isolate } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { createAppTranslator } from '@/lib/app-translator'
import { formatCalendarDay } from '@/lib/app-locale'
import './lib-lane-catalogs'

export type DashCopy = {
  locale: string
  /** The stored digit preference (`latn` or `arab`), for surfaces that format a day themselves. */
  numerals: string
  dir: 'ltr' | 'rtl'
  /** Catalog text for `key`, or `fallback` when the key is not in any catalog. */
  c: (key: string, fallback: string, params?: Record<string, string | number>) => string
  /** The translator itself, for agenda rows that carry their own message keys. */
  t: ReturnType<typeof createTranslator>['t']
  /** Wrap user content so it keeps its own direction inside translated chrome. */
  bidi: (text: string) => string
  /** Translate a message key whose string params are user content (isolated under RTL). */
  tUser: (key: string, params?: Record<string, string | number>) => string
}

export function makeDashCopy(locale: string, numerals: string): DashCopy {
  const tr = createAppTranslator(locale, numerals)
  const bidi = (text: string) => (tr.dir === 'rtl' ? isolate(text) : text)
  return {
    locale: tr.locale,
    numerals,
    dir: tr.dir,
    t: tr.t,
    c: (key, fallback, params) => {
      const v = tr.t(key, params)
      return v === key ? fallback : v
    },
    bidi,
    tUser: (key, params) =>
      tr.t(
        key,
        params &&
          Object.fromEntries(
            Object.entries(params).map(([k, v]) => [k, typeof v === 'string' ? bidi(v) : v]),
          ),
      ),
  }
}

/** English-only copy, used by pure helpers and tests when no locale is in play. */
export const EN_COPY: DashCopy = makeDashCopy('en', 'latn')

export function useDashCopy(): DashCopy {
  return makeDashCopy(
    useStoredSetting<string>('language.locale'),
    useStoredSetting<string>('language.numerals'),
  )
}

/** Plain English plural pick for fallbacks. */
export function en(n: number, one: string, many: string): string {
  return n === 1 ? one : many
}

/**
 * The second line of an open loop, in the reader's language.
 *
 * A lesson carries its course title, which is user content and only needs isolating. An exam
 * carries a calendar day, and a calendar day is not an instant and not a sentence: the handler
 * used to put the stored `2026-12-11` straight into this line, so it printed that in Arabic and
 * in English alike (#3188). The day is formatted here, in the reader's locale and digits.
 */
export function loopDetail(
  loop: { kind: 'lesson' | 'exam'; context: string; examDate?: string },
  cp: DashCopy = EN_COPY,
): string {
  if (loop.kind === 'exam' && loop.examDate) {
    return formatCalendarDay(loop.examDate, cp.locale, cp.numerals)
  }
  return loop.context
}
