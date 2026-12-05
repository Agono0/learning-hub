/**
 * Accessibility suggestion (spec 18.60 NDG-005). Says it once, then stays quiet.
 */

export interface A11ySuggestion {
  show: boolean
  key: string | null
  params: Record<string, string>
  /** Rule 3: what accepting changes. */
  setting: { textScale: number } | null
}

/** Rule 1: once, ever, per reader. Rule 5: the test that pins it is the one where it is asked twice. */
export function a11ySuggestion(
  input: { textScale: number; contrastLow: boolean },
  state: { shown: boolean; enabled: boolean; dismissed: boolean },
): A11ySuggestion {
  if (!state.enabled || state.shown || state.dismissed)
    return { show: false, key: null, params: {}, setting: null }
  const tooSmall = input.textScale < 1
  if (!tooSmall && !input.contrastLow) return { show: false, key: null, params: {}, setting: null }
  return {
    show: true,
    key: 'l7a.prompts.a11y',
    params: { scale: String(Math.max(1, input.textScale)) },
    setting: { textScale: 1.15 },
  }
}
