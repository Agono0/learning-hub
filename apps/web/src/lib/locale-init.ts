/**
 * Pre-paint locale and direction (I18N-002, LAN-001/003, R1).
 *
 * `resolveDocumentLocale` is the single rule for <html lang> and <html dir>.
 * `LOCALE_INIT_SCRIPT` is the same rule as an inline script that runs in <head>
 * before first paint, reading localStorage only (no cookie), so the web build and
 * the static Tauri export share one path. Keep the two in sync: the unit test
 * runs the script against the function.
 */

export type DocumentDirection = 'ltr' | 'rtl'

const RTL_LOCALES = ['ar']

/** Resolves lang and dir from the stored locale and direction override. */
export function resolveDocumentLocale(
  locale: string | null | undefined,
  override: string | null | undefined,
): { lang: string; dir: DocumentDirection } {
  const lang = locale === 'ar' ? 'ar' : 'en'
  const auto: DocumentDirection = RTL_LOCALES.includes(lang) ? 'rtl' : 'ltr'
  const dir: DocumentDirection = override === 'ltr' || override === 'rtl' ? override : auto
  return { lang, dir }
}

/** Inline script (plain ES5) applied before first paint. Fails silent, like the theme script. */
export const LOCALE_INIT_SCRIPT = `(function(){try{function g(k){var v=localStorage.getItem(k);return v===null?null:JSON.parse(v)}var l=g('language.locale')==='ar'?'ar':'en';var o=g('language.direction-override');var d=(o==='ltr'||o==='rtl')?o:(l==='ar'?'rtl':'ltr');var h=document.documentElement;h.lang=l;h.dir=d;h.dataset.lhBootDir=d;}catch(e){}})();`

/** The direction applied at load, written by the init script; null when it did not run. */
export function bootDirection(): DocumentDirection | null {
  if (typeof document === 'undefined') return null
  const v = document.documentElement.dataset.lhBootDir
  return v === 'ltr' || v === 'rtl' ? v : null
}
