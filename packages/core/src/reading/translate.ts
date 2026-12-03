/**
 * Translate a selection (spec 18.39 LKP-002). Machine output is labelled, the original stays on screen, and text
 * leaves the device only with consent.
 */

export interface TranslationRequest {
  text: string
  from: string
  to: string
}

export type TranslationPlan =
  | {
      kind: 'machine'
      from: string
      to: string
      original: string
      labelKey: string
      needsConsent: boolean
    }
  | { kind: 'unsupported'; from: string; to: string; key: string }

/**
 * Rules 1, 2, 5 and 6.
 *
 * `onDevice` decides whether consent is needed at all: an on-device engine needs none, a remote one does, and the
 * caller must have asked before this returns a machine plan it can run.
 */
export function planTranslation(
  request: TranslationRequest,
  input: { supportedPairs: readonly string[]; onDevice: boolean; networkConsent: boolean },
): TranslationPlan {
  const pair = `${request.from}>${request.to}`
  if (!input.supportedPairs.includes(pair)) {
    return {
      kind: 'unsupported',
      from: request.from,
      to: request.to,
      key: 'l6z.translate.unsupported',
    }
  }
  const needsConsent = !input.onDevice && !input.networkConsent
  return {
    kind: 'machine',
    from: request.from,
    to: request.to,
    // Rule 6: the original travels with the result so the popover can always show it.
    original: request.text,
    labelKey: 'l6z.translate.machine',
    needsConsent,
  }
}

/** Rule 4: a translation can be kept as a note, with the original beside it so the pair stays readable. */
export function translationNote(request: TranslationRequest, translated: string): string {
  return `${request.text}\n→ ${translated}`
}
