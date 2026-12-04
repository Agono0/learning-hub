/**
 * The words the extension's screens show (CAP-25 to CAP-28).
 *
 * The a11y and settings modules return template keys; which message applies is their decision and
 * only the copy lives in the catalog. CAP-28 moved every literal this extension used to hold into
 * the `a16-extension-screens` lane (both locales) and reads the catalog here, so a screen never
 * carries its own English. Keys that already exist in the capture lanes are read from the same
 * bundle (./i18n).
 */
import { currentLocale, directionOf, translate, type ExtensionLocale } from './i18n'

/** The sentence for a template key in the page's locale, with {name} slots filled. */
export function text(key: string, params: Record<string, string | number> = {}): string {
  return translate(currentLocale(), key, params)
}

/**
 * Fills every element that carries `data-i18n` (text), `data-i18n-placeholder` or `data-i18n-title`
 * from the catalog, then sets the document's `lang` and `dir`. The static words in popup.html,
 * options.html and blocked.html are the page's own labels; without this pass they stay English
 * inside an Arabic layout.
 */
export function localizeDocument(
  doc: Document = document,
  locale: ExtensionLocale = currentLocale(),
): void {
  doc.documentElement.lang = locale
  doc.documentElement.dir = directionOf(locale)
  for (const el of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n
    if (key) el.textContent = translate(locale, key)
  }
  for (const el of doc.querySelectorAll<HTMLElement>('[data-i18n-placeholder]')) {
    const key = el.dataset.i18nPlaceholder
    if (key) el.setAttribute('placeholder', translate(locale, key))
  }
  for (const el of doc.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    const key = el.dataset.i18nTitle
    if (key) el.textContent = translate(locale, key)
  }
  const titleKey = doc.documentElement.dataset.i18nTitle
  if (titleKey) doc.title = translate(locale, titleKey)
}
