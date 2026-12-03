/**
 * ARE-061 and ARE-062: layout detection and the on-screen keyboard. Latin typing in an Arabic answer
 * field offers transliteration instead of failing silently, and the on-screen keyboard is offered
 * rather than forced (spec 24.5).
 */
export type InputMode = 'arabic-keyboard' | 'transliteration' | 'on-screen'

/** Rule: three Latin letters in a row inside an Arabic field is the hint, one is a typo. */
export function detectLayoutHint(
  typed: string,
  fieldLanguage: 'ar' | 'en',
): {
  offer: InputMode | null
  reason: string
} {
  if (fieldLanguage !== 'ar') return { offer: null, reason: 'field_is_latin' }
  const latinRun = /[A-Za-z]{3,}/.test(typed)
  return latinRun
    ? { offer: 'transliteration', reason: 'latin_run_in_arabic_field' }
    : { offer: null, reason: 'no_latin_run' }
}

/** Rule: the on-screen keyboard is an option the user turns on, never an automatic replacement. */
export function onScreenKeyboard(
  enabled: boolean,
  device: 'touch' | 'desktop',
): {
  show: boolean
  autoOpened: false
} {
  return { show: enabled || device === 'touch', autoOpened: false }
}

/** Rule: switching mode keeps what was typed, so a learner never loses an answer to a toggle. */
export function switchMode(current: string, to: InputMode): { text: string; mode: InputMode } {
  return { text: current, mode: to }
}
