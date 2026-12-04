/**
 * How confident recognition was, and what the app is allowed to say about it (spec 18/15 TLR-005).
 *
 * Each page gets a band from its mean word confidence, low pages are named with a count, and the
 * language is chosen per document with Arabic and English always offered (rules 1 to 3). A band is
 * the only statement this product makes: no character accuracy figure appears in the interface
 * (rule 7), which is why every function here returns a message key and never a number to show.
 *
 * Nothing here computes a confidence. The recognizer reports one per page and this module turns it
 * into the three bands the reader shows.
 */

export type ConfidenceBand = 'high' | 'medium' | 'low'

/** Rule 1: the mean word confidence at or above this is a high band. */
export const HIGH_CONFIDENCE = 0.85

/** Rule 1: the mean word confidence at or above this is a medium band; below it, low. */
export const MEDIUM_CONFIDENCE = 0.6

/**
 * Rule 1: the band for a mean word confidence. A page with no reading at all is low rather than
 * high: an absent number is not a good one.
 */
export function bandFor(meanWordConfidence: number | null | undefined): ConfidenceBand {
  if (meanWordConfidence === null || meanWordConfidence === undefined) return 'low'
  if (!Number.isFinite(meanWordConfidence)) return 'low'
  if (meanWordConfidence >= HIGH_CONFIDENCE) return 'high'
  if (meanWordConfidence >= MEDIUM_CONFIDENCE) return 'medium'
  return 'low'
}

export interface BandedPage {
  pageId: string
  confidence: number | null
}

/** Rule 1: every finished page with its band, in the order given. */
export function pageBands(
  pages: readonly BandedPage[],
): { pageId: string; band: ConfidenceBand }[] {
  return pages.map((p) => ({ pageId: p.pageId, band: bandFor(p.confidence) }))
}

/** Rule 2: the pages the grid marks and the run summary counts. */
export function lowConfidencePages(pages: readonly BandedPage[]): string[] {
  return pages.filter((p) => bandFor(p.confidence) === 'low').map((p) => p.pageId)
}

/** Rule 2: the count the summary names, by band. */
export function bandCounts(pages: readonly BandedPage[]): Record<ConfidenceBand, number> {
  const counts: Record<ConfidenceBand, number> = { high: 0, medium: 0, low: 0 }
  for (const page of pages) counts[bandFor(page.confidence)] += 1
  return counts
}

/** Rule 7: the only thing said about quality, as a key the lane translates. */
export function bandLabelKey(band: ConfidenceBand): string {
  return `read.ocr.confidence.${band}`
}

/** Rule 3: Arabic and English are always offered, whatever the device language is. */
export const ALWAYS_OFFERED_LANGUAGES = ['ar', 'en'] as const

/**
 * Rule 3: the short list the language picker shows, with the device language first and a default of
 * its base language, then Arabic and English. A device language already in the list is not repeated.
 */
export function languageChoices(deviceLanguage: string): string[] {
  const base = (deviceLanguage || '').toLowerCase().split(/[-_]/)[0] ?? ''
  const out: string[] = []
  if (base) out.push(base)
  for (const language of ALWAYS_OFFERED_LANGUAGES) if (!out.includes(language)) out.push(language)
  return out
}

/** Rule 3: the language a new run starts in, before the user changes it. */
export function defaultLanguage(deviceLanguage: string): string {
  return languageChoices(deviceLanguage)[0] ?? 'en'
}

/** Rule 5: a low band page offers a re-run with a different language; a good one does not nag. */
export function offersLanguageChange(band: ConfidenceBand): boolean {
  return band === 'low'
}

/** Rule 4: one run covers a page with both scripts; the picker never asks for a second language. */
export function needsSecondRun(): boolean {
  return false
}
