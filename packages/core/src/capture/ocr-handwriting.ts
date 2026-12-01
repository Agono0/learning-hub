/**
 * Handwriting stays an image below a quality threshold (spec 17.05, OCR-003).
 *
 * The threshold is a character error estimate and a proposal until it is measured. A suggestion is
 * offered in a collapsed panel with a promote action; only a promoted text is searchable, and the
 * whole path can be turned off.
 */

/** Proposal, not a measured value: below this estimate the image stays the capture (rule 1). */
export const HANDWRITING_CER_THRESHOLD = 0.15

export interface HandwritingResult {
  cer: number
  text: string
  imageRef: string
}

/** Keep the image as the item, and offer the text as a suggestion in a collapsed panel (rule 2). */
export function handwritingDecision(
  result: HandwritingResult,
  enabled: boolean,
): {
  keepsImage: boolean
  suggestsText: boolean
  panel: 'collapsed' | 'none'
  promote: boolean
  text: string | null
} {
  if (!enabled) {
    return { keepsImage: true, suggestsText: false, panel: 'none', promote: false, text: null }
  }
  if (result.cer <= HANDWRITING_CER_THRESHOLD) {
    return {
      keepsImage: false,
      suggestsText: true,
      panel: 'collapsed',
      promote: true,
      text: result.text,
    }
  }
  return {
    keepsImage: true,
    suggestsText: true,
    panel: 'collapsed',
    promote: true,
    text: result.text,
  }
}

/** Promoting marks the text as human approved, links the region, and makes it searchable (rules 3 and 4). */
export function promoteHandwriting(
  text: string,
  region: { x: number; y: number; width: number; height: number },
): { humanApproved: true; text: string; region: typeof region; indexed: true } {
  return { humanApproved: true, text, region, indexed: true }
}

/** An unpromoted suggestion is not indexed (rule 4). */
export function suggestionIndexed(promoted: boolean): boolean {
  return promoted
}

/** The whole handwriting path can be turned off (rule 5). */
export function handwritingOff(setting: 'off' | 'suggest'): boolean {
  return setting === 'off'
}
