/**
 * Pre-paint locale and direction (I18N-002, LAN-001/003, R1).
 *
 * `resolveDocumentLocale` is the single rule for <html lang> and <html dir>.
 * `buildLocaleInitScript` writes the same rule as an inline script that runs in <head> before
 * first paint, reading localStorage only (no cookie), so the web build and the static Tauri export
 * share one path.
 *
 * The script is GENERATED from the locale manifest (`@learning-hub/core/i18n/locales`): the list of
 * shipped codes and the right-to-left subset are serialized into it, so a language added to the
 * manifest reaches the script with no edit here. What keeps the script and the function in step is
 * `tests/locale-init.test.ts`, which runs the script against the function for every code in the
 * manifest, for a table of device language lists, and for a synthetic manifest with a language the
 * app does not ship: a hand-written list or a hard-coded code in the script fails there.
 *
 * Device language: a person who never chose a language gets the one their device asks for, when it
 * is shipped (`navigator.languages`, matched on the base language), otherwise English. A stored
 * choice always wins, and a stored value that is not a shipped code reads as English, as before.
 */
import {
  DEFAULT_LOCALE,
  LOCALES,
  deviceLocale,
  type LocaleEntry,
} from '@learning-hub/core/i18n/locales'

export type DocumentDirection = 'ltr' | 'rtl'

/**
 * Resolves lang and dir from the stored locale and direction override.
 *
 * `locale` null or undefined means nothing is stored: the device's `languages` decide. Anything
 * else that is not a shipped code reads as English.
 */
export function resolveDocumentLocale(
  locale: string | null | undefined,
  override: string | null | undefined,
  languages: readonly string[] = [],
  locales: readonly Pick<LocaleEntry, 'code' | 'dir'>[] = LOCALES,
): { lang: string; dir: DocumentDirection } {
  const codes = locales.map((l) => l.code)
  const lang =
    locale === null || locale === undefined
      ? deviceLocale(languages, codes)
      : codes.includes(locale)
        ? locale
        : DEFAULT_LOCALE
  const auto: DocumentDirection = locales.find((l) => l.code === lang)?.dir ?? 'ltr'
  const dir: DocumentDirection = override === 'ltr' || override === 'rtl' ? override : auto
  return { lang, dir }
}

/**
 * The inline script (plain ES5) applied before first paint, built from a manifest. Fails silent,
 * like the theme script. Codes come from the manifest, whose test requires 2 or 3 lowercase
 * letters, and are serialized as JSON, so nothing here is concatenated raw.
 */
export function buildLocaleInitScript(
  locales: readonly Pick<LocaleEntry, 'code' | 'dir'>[] = LOCALES,
): string {
  const codes = JSON.stringify(locales.map((l) => l.code))
  const rtl = JSON.stringify(locales.filter((l) => l.dir === 'rtl').map((l) => l.code))
  return (
    `(function(){try{var C=${codes},R=${rtl},D=${JSON.stringify(DEFAULT_LOCALE)};` +
    `function g(k){var v=localStorage.getItem(k);return v===null?null:JSON.parse(v)}` +
    `var s=g('language.locale'),l=null;` +
    `if(s===null){var N=typeof navigator!=='undefined'?navigator:{};` +
    `var n=N.languages&&N.languages.length?N.languages:(N.language?[N.language]:[]);` +
    `for(var i=0;i<n.length&&l===null;i++){var b=String(n[i]).replace(/_/g,'-').toLowerCase().split('-')[0];if(C.indexOf(b)>-1)l=b}}` +
    `else if(typeof s==='string'&&C.indexOf(s)>-1)l=s;` +
    `if(l===null)l=D;` +
    `var o=g('language.direction-override');var d=(o==='ltr'||o==='rtl')?o:(R.indexOf(l)>-1?'rtl':'ltr');` +
    `var h=document.documentElement;h.lang=l;h.dir=d;h.dataset.lhBootDir=d;}catch(e){}})();`
  )
}

/** The script for the shipped manifest; layout.tsx inlines it in <head>. */
export const LOCALE_INIT_SCRIPT = buildLocaleInitScript()

/** The direction applied at load, written by the init script; null when it did not run. */
export function bootDirection(): DocumentDirection | null {
  if (typeof document === 'undefined') return null
  const v = document.documentElement.dataset.lhBootDir
  return v === 'ltr' || v === 'rtl' ? v : null
}
