/**
 * The offline banner's words, in English and Arabic (spec 16.76 UIC-003 rule 6, acceptance
 * "the banner and dismiss label show in Arabic").
 *
 * They used to sit here as a local `{ en, ar }` pair, so no lane could lint them and the Arabic
 * quality ratchet never saw them: `scripts/check-arabic-quality.mjs` walks the lanes, and this file
 * is not one of the side-by-side modules that script names. The strings now live in the
 * `offline-banner` lane (English) and its `.ar` sibling; this module is the view the banner reads,
 * and it layers that lane over the shared catalogs so a shared key still resolves and an Arabic
 * miss falls back to English. The banner splits its sentence in two because the first part is the
 * strong one.
 */
import { layerCatalogs, type Translator } from '@learning-hub/core/i18n/index'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/offline-banner'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/offline-banner.ar'
import { createAppTranslator } from '@/lib/app-translator'

function offlineBannerTranslator(locale: string, numerals: string): Translator {
  return createAppTranslator(locale, numerals, {
    catalogs: layerCatalogs({ en: laneEn, ar: laneAr }),
  })
}

/** Which of the two notices the banner is showing: the reader's link, or our server. */
export type OfflineBannerKind = 'offline' | 'server'

export interface OfflineBannerTexts {
  title: string
  body: string
  dismiss: string
  dir: 'ltr' | 'rtl'
}

/**
 * Everything the banner shows, resolved for a locale. The component renders exactly this, so the
 * tests can read the strings that actually reach the screen without a DOM.
 */
export function offlineBannerTexts(
  locale: string,
  kind: OfflineBannerKind = 'offline',
  /** The reader's numeral preference; 'auto' is the registry default (Latin digits). */
  numerals = 'auto',
): OfflineBannerTexts {
  const { t, dir } = offlineBannerTranslator(locale, numerals)
  const title = kind === 'server' ? 'offlineBanner.serverTitle' : 'offlineBanner.title'
  const body = kind === 'server' ? 'offlineBanner.serverBody' : 'offlineBanner.body'
  const dismiss = kind === 'server' ? 'offlineBanner.serverDismiss' : 'offlineBanner.dismiss'
  return { title: t(title), body: t(body), dismiss: t(dismiss), dir }
}
