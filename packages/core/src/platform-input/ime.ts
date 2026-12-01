/**
 * @file ime.ts
 * @description IME, composition, dead-key and emoji input rules (spec 25, PLAT-172, PLAT-554,
 * PLAT-558, PLAT-561).
 *
 * Pure, no I/O. Composition is never committed early (PLAT-172 rule 5); it survives app
 * backgrounding (PLAT-554 rule 1) and a crash loses at most the in-flight composition, never
 * committed text (rule 2).
 */

/** Input type a field declares so the right keyboard opens (PLAT-172 rule 1). */
export type FieldInputType = 'digits' | 'email' | 'text' | 'password' | 'search'

export function inputTypeFor(
  field: 'pairing-code' | 'sign-in-email' | 'title' | 'password' | 'search',
): FieldInputType {
  switch (field) {
    case 'pairing-code':
      return 'digits'
    case 'sign-in-email':
      return 'email'
    case 'password':
      return 'password'
    case 'search':
      return 'search'
    default:
      return 'text'
  }
}

/**
 * What survives an interruption mid-composition. Backgrounding keeps the composition running
 * (PLAT-554 rule 1); a crash loses only the uncommitted span (rule 2). IME switching
 * mid-composition commits or cancels per platform convention, never corrupts (rule 3).
 */
export type CompositionInterruption = 'background' | 'crash' | 'ime-switch'

export type CompositionOutcome = 'resume' | 'lose-in-flight-only' | 'platform-commit-or-cancel'

export function compositionOutcome(interruption: CompositionInterruption): CompositionOutcome {
  switch (interruption) {
    case 'background':
      return 'resume'
    case 'crash':
      return 'lose-in-flight-only'
    default:
      return 'platform-commit-or-cancel'
  }
}

/** Whether the keyboard may cover the focused field (PLAT-172 rule 4): never. */
export function keyboardMayCoverFocusedField(): false {
  return false
}

/** Whether anything may disable the dictation microphone key (PLAT-172 rule 3): never. */
export function dictationDisableAllowed(): false {
  return false
}

/**
 * Normalization: committed text normalizes to NFC on save (PLAT-558 rule 3, proposal) and search
 * treats precomposed and decomposed forms as equal (rule 2). Pure string ops only.
 */
export function normalizeOnSave(text: string): string {
  return text.normalize('NFC')
}

export function searchFormsEqual(a: string, b: string): boolean {
  return a.normalize('NFC') === b.normalize('NFC')
}

/**
 * Grapheme-aware cursor step so ZWJ sequences and skin-tone modifiers move as single units
 * (PLAT-561 rule 4). Uses Intl.Segmenter grapheme segmentation.
 */
export function nextGraphemeBoundary(text: string, from: number, direction: 1 | -1): number {
  const segmenter = new Intl.Segmenter('und', { granularity: 'grapheme' })
  const segments = [...segmenter.segment(text)]
  const boundaries = [0, ...segments.map((s) => s.index + s.segment.length)]
  if (direction === 1) {
    for (const b of boundaries) if (b > from) return b
    return text.length
  }
  for (let i = boundaries.length - 1; i >= 0; i--) if (boundaries[i] < from) return boundaries[i]
  return 0
}

/** Cross-platform sync keeps emoji codepoints; each device renders its own font (PLAT-561 rule 2). */
export function emojiSyncPreservesCodepoints(): true {
  return true
}
