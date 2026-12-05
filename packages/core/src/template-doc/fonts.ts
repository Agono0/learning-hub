/**
 * Fonts a template may name (VTB-122). A template carries an app font id from
 * a fixed list, never a font file. An unknown id falls back to the app stack
 * and the caller gets a flag so the details page can say so. Arabic runs use
 * the Arabic stack whatever Latin font the template chose.
 */
export const APP_FONTS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "Cascadia Mono", Menlo, monospace',
  rounded: 'ui-rounded, "Nunito", system-ui, sans-serif',
} as const

export const ARABIC_STACK =
  '"Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, system-ui, sans-serif'

export type AppFontId = keyof typeof APP_FONTS

export interface ResolvedFont {
  stack: string
  /** True when the id was not in the list and the default stack was used. */
  fellBack: boolean
}

/** True for a BCP 47 tag whose primary language is Arabic. */
export function isArabicLang(lang: string | undefined): boolean {
  return !!lang && /^ar(?:-|$)/i.test(lang)
}

export function resolveFont(id: string, lang?: string): ResolvedFont {
  const known = Object.prototype.hasOwnProperty.call(APP_FONTS, id)
  if (isArabicLang(lang)) return { stack: ARABIC_STACK, fellBack: !known }
  return {
    stack: known ? APP_FONTS[id as AppFontId] : APP_FONTS.sans,
    fellBack: !known,
  }
}
