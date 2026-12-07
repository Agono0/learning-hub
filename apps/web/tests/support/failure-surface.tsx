/**
 * One harness for asserting a surface's failure copy in Arabic.
 *
 * Nine surfaces render `LocalizedLoadFailure` and have no DOM test at all, so their failure copy
 * cannot be asserted - which is how a raw key (`failure.what.batteryReading`) and eleven English
 * nouns sat on screen unnoticed. Each surface's own setup differs, but the three things that decide
 * whether the sentence is Arabic do not: the translator the component reads, the catalog lanes it
 * resolves against, and the assertion. This module owns those three, so attaching a surface is the
 * component's own props and one rejected read.
 *
 * Usage, in the surface's test file:
 *
 *   vi.mock('@/lib/use-app-translator', () => arabicTranslatorModule('ar'))
 *   vi.mock('@/lib/transport', () => rejectingTransport())
 *   render(<TheSurface ... />)
 *   expectArabicFailure(await screen.findByTestId('localized-load-failure'), 'the surface')
 *
 * `vi.mock` is hoisted per file, so the factories live here and the test file passes them straight
 * through; a factory that reads a value imported by the test would see the import before it ran.
 */
import { ar as arFrame } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { en as enFrame } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as arNouns } from '@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'
import { en as enNouns } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { ar as arRetry } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50.ar'
import { en as enRetry } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

export type FailureLocale = 'ar' | 'en'

/** The frame, the nouns and the retry label, in one locale, plus whatever lanes the surface adds. */
export function failureCatalog(
  locale: FailureLocale,
  extra: Record<string, string>[] = [],
): Record<string, string> {
  const base =
    locale === 'ar'
      ? { ...arFrame, ...arNouns, ...arRetry }
      : { ...enFrame, ...enNouns, ...enRetry }
  return Object.assign({}, base, ...extra) as Record<string, string>
}

/**
 * A translator over that catalog. A key with no value resolves to the key itself, which is what the
 * app does and what the assertion is there to catch.
 */
export function failureT(
  locale: FailureLocale,
  extra: Record<string, string>[] = [],
): (key: string, params?: Record<string, string | number>) => string {
  const catalog = failureCatalog(locale, extra)
  return (key, params) =>
    catalog[key] === undefined
      ? key
      : catalog[key].replace(/\{(\w+)\}/g, (_, name: string) =>
          String(params?.[name] ?? `{${name}}`),
        )
}

/**
 * The module shape `vi.mock('@/lib/use-app-translator', …)` needs. `extra` carries the lanes the
 * surface itself paints, so its own nouns resolve: a surface whose lane is missing renders its key,
 * and the assertion would report a key the app resolves fine in production.
 */
export function arabicTranslatorModule(
  locale: FailureLocale = 'ar',
  extra: Record<string, string>[] = [],
) {
  const t = failureT(locale, extra)
  return { useAppTranslator: () => ({ dir: locale === 'ar' ? 'rtl' : 'ltr', t }) }
}
