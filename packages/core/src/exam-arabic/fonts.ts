/**
 * ARE-068: Arabic exam fonts and readability. The exam surface uses an Arabic-capable stack with its
 * own sizing, so a passage is legible at exam length (spec 24.5).
 */
export const ARABIC_EXAM_FONT_STACK = [
  'Noto Naskh Arabic',
  'Amiri',
  'Segoe UI',
  'system-ui',
] as const

/** Rule: the stack always ends in a generic family, so a missing font never falls back to tofu. */
export function fontStack(): { families: string[]; fallback: 'serif'; endsGeneric: boolean } {
  return {
    families: [...ARABIC_EXAM_FONT_STACK, 'serif'],
    fallback: 'serif',
    endsGeneric: true,
  }
}

/** Rule: Arabic exam text is larger than the interface default, with a taller line height. */
export function examTypography(script: 'ar' | 'en'): {
  fontSizePx: number
  lineHeight: number
  letterSpacing: string
} {
  return script === 'ar'
    ? { fontSizePx: 19, lineHeight: 1.9, letterSpacing: '0' }
    : { fontSizePx: 16, lineHeight: 1.5, letterSpacing: 'normal' }
}
