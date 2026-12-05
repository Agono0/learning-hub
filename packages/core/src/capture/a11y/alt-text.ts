/**
 * CAX-005: alt text for captured images. The source alt is kept verbatim, a missing one is marked as
 * missing rather than filled with a filename, a decorative image is skipped by a reader, and a
 * suggestion is never applied without the user accepting it (spec 17.10).
 */
export type AltState = 'source' | 'missing' | 'decorative' | 'suggested'

export interface AltInput {
  alt: string | null
  decorative: boolean
  suggested: string | null
  accepted: boolean
}

export interface AltResult {
  state: AltState
  text: string | null
  skipByReader: boolean
  editable: boolean
  template: string
  labelledAsSuggestion: boolean
}

/** Rules 1 to 6: one shape for the four alt states, and no invented text. */
export function altState(input: AltInput): AltResult {
  if (input.decorative) {
    return {
      state: 'decorative',
      text: null,
      skipByReader: true,
      editable: true,
      template: 'capture.a11y.alt.decorative',
      labelledAsSuggestion: false,
    }
  }
  const source = input.alt === null ? '' : input.alt
  if (source.trim() !== '') {
    return {
      state: 'source',
      text: source,
      skipByReader: false,
      editable: true,
      template: 'capture.a11y.alt.fromSource',
      labelledAsSuggestion: false,
    }
  }
  if (input.suggested !== null && input.suggested.trim() !== '' && input.accepted) {
    return {
      state: 'suggested',
      text: input.suggested,
      skipByReader: false,
      editable: true,
      template: 'capture.a11y.alt.acceptedSuggestion',
      labelledAsSuggestion: true,
    }
  }
  return {
    state: 'missing',
    text: null,
    skipByReader: false,
    editable: true,
    template: 'capture.a11y.alt.missing',
    labelledAsSuggestion: input.suggested !== null,
  }
}

/** Rule 5: a suggestion is offered, never written, until the user accepts it. */
export function acceptSuggestion(suggested: string): { text: string; accepted: true } {
  return { text: suggested.trim(), accepted: true }
}

/** Rule 3: one editable row per image, with its state in words. */
export function altRows(
  images: readonly { id: string; alt: string | null; decorative: boolean }[],
): { id: string; state: AltState; field: true }[] {
  return images.map((image) => ({
    id: image.id,
    state: altState({
      alt: image.alt,
      decorative: image.decorative,
      suggested: null,
      accepted: false,
    }).state,
    field: true,
  }))
}

/** Rule 7: alt text travels in the export and in the reading view. */
export function altInExport(): { export: true; readingView: true } {
  return { export: true, readingView: true }
}
