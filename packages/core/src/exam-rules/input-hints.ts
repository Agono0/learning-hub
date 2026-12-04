/**
 * Learning HUB: the offer to turn on transliteration when a learner types
 * Latin letters into an Arabic answer field (ARE-061). The check reads typed
 * characters only. It never inspects the physical keyboard layout, and it
 * never switches a mode on its own.
 */

export interface HintContext {
  /** Language the field expects, as a BCP 47 primary subtag. */
  expectedLanguage: string
  /** What is in the field now. */
  typed: string
  /** Whether transliteration is already on for this field. */
  transliterationOn: boolean
  /** The device reports an Arabic system keyboard. */
  systemKeyboardIsArabic: boolean
  deckId: string
  dismissedDecks: ReadonlySet<string>
}

const LATIN_LETTER = /[A-Za-z]/

/** Latin input into an Arabic field is the only trigger. */
export function shouldOfferTransliteration(ctx: HintContext): boolean {
  if (ctx.expectedLanguage.toLowerCase().split('-')[0] !== 'ar') return false
  if (ctx.transliterationOn) return false
  if (ctx.systemKeyboardIsArabic) return false
  if (ctx.dismissedDecks.has(ctx.deckId)) return false
  const last = [...ctx.typed.trimEnd()].pop()
  return last !== undefined && LATIN_LETTER.test(last)
}

/** Dismissal is remembered per deck. Returns a new set. */
export function dismissHint(dismissed: ReadonlySet<string>, deckId: string): ReadonlySet<string> {
  return new Set([...dismissed, deckId])
}

/** The stored form for the device-local flag: a sorted list of deck ids. */
export function serializeDismissals(dismissed: ReadonlySet<string>): string[] {
  return [...dismissed].sort()
}

export function parseDismissals(raw: unknown): ReadonlySet<string> {
  if (!Array.isArray(raw)) return new Set()
  return new Set(raw.filter((x): x is string => typeof x === 'string' && x.length > 0))
}

export type ArabicInputMode = 'arabic-keyboard' | 'transliteration' | 'on-screen'

/**
 * The on-screen Arabic keyboard is offered, never forced (ARE-062). A touch
 * device gets it without asking because there is no other keyboard; on a
 * desktop the learner turns it on. `autoOpened` is always false: a keyboard
 * that opens itself covers the question the learner was reading.
 */
export function onScreenKeyboard(
  enabled: boolean,
  device: 'touch' | 'desktop',
): { show: boolean; autoOpened: false } {
  return { show: enabled || device === 'touch', autoOpened: false }
}

/**
 * Switching input mode keeps what was typed (ARE-062). The text is the
 * learner's answer, not a property of the mode, so a toggle never costs them
 * what they have written.
 */
export function switchInputMode(
  current: string,
  to: ArabicInputMode,
): { text: string; mode: ArabicInputMode } {
  return { text: current, mode: to }
}
