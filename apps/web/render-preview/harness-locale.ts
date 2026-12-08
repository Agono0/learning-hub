/**
 * The one place an entry decides which language its page renders in.
 *
 * Before this module the harness had two conventions and a third that was neither: some entries read
 * `?lang=ar`, some read `?locale=ar`, and fourteen entries set `document.documentElement.lang = 'en'`
 * outright, so a sweep that asked every page for Arabic photographed those fourteen in English and
 * filed the result as a locale question. One parameter name, read here, ends that.
 *
 * What "Arabic" means is the app's own mechanism, not a harness invention: the locale lives in the
 * device settings store as `language.locale` (see components/LocaleBootstrap.tsx), and the document
 * attributes follow it. So this seeds the store, sets `<html lang>`/`dir`, and hands back the locale
 * the entry should load the catalog for.
 *
 *   ?lang=ar    Arabic, `dir=rtl`, `language.locale` seeded to `ar`
 *   ?locale=ar  the older name for the same thing, still accepted
 *   neither     English
 */

export type HarnessLocale = 'en' | 'ar'

/** The locale the query string asks for. `?lang` wins, `?locale` is the older spelling. */
export function harnessLocale(): HarnessLocale {
  const params = new URLSearchParams(window.location.search)
  const asked = params.get('lang') ?? params.get('locale')
  return asked === 'ar' ? 'ar' : 'en'
}

/**
 * Seeds the stored locale and sets the document up the way the app does, then returns the locale.
 * A document without storage still draws, so a blocked-storage run stays a useful shot.
 */
export function applyHarnessLocale(theme?: string): HarnessLocale {
  const locale = harnessLocale()
  try {
    window.localStorage.setItem('language.locale', JSON.stringify(locale))
  } catch {
    /* a document without storage still draws */
  }
  document.documentElement.lang = locale
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  if (theme) document.documentElement.dataset.theme = theme
  return locale
}
