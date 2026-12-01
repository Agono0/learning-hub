/**
 * @file pdf.ts
 * @description PDF export rules: metadata privacy, font embedding and memory-bounded generation
 * (spec 25, PLAT-251, PLAT-636, PLAT-638, PLAT-900).
 *
 * Pure, no I/O. The export layer renders through the print pipeline so PDF layout matches printing
 * (PLAT-251 rule 1, PLAT-252 rule 2); these rules govern what the result carries and how big jobs
 * degrade.
 */

/**
 * Metadata a generated PDF may carry: title, app name and creation date, nothing else
 * (PLAT-251 rule 3, PLAT-900 rule 4). Author and device identifiers strip by default
 * (PLAT-638 rule 1); nothing personal beyond the content itself (PLAT-900 rule 4).
 */
export interface PdfMetadataInput {
  title?: string | null
  author?: string | null
  creator?: string | null
  producer?: string | null
  deviceId?: string | null
  [key: string]: string | null | undefined
}

export interface PdfMetadata {
  title: string
  creator: string
  creationDate: string
}

export const PDF_APP_NAME = 'Learning Hub'

export function sanitizePdfMetadata(input: PdfMetadataInput, creationDate: string): PdfMetadata {
  return {
    title: typeof input.title === 'string' && input.title.length > 0 ? input.title : 'Untitled',
    creator: PDF_APP_NAME,
    creationDate,
  }
}

/**
 * Font embedding policy (PLAT-636): every used font embeds or subsets (rule 1), licensing for
 * embedding is verified per font (rule 2), Arabic and complex-script shaping must survive
 * embedding (rule 3), and missing glyphs fall back per the font stack with the gap logged
 * (rule 4). A font that may not embed blocks the export rather than shipping unembedded output
 * that depends on viewer fonts.
 */
export type FontEmbeddingDecision = 'embed-subset' | 'block-unlicensed'

export function fontEmbeddingDecision(font: { embeddableLicense: boolean }): FontEmbeddingDecision {
  return font.embeddableLicense ? 'embed-subset' : 'block-unlicensed'
}

/** A glyph that no stacked font covers falls back and the gap is logged (PLAT-636 rule 4). */
export function missingGlyphHandling(): 'fallback-and-log' {
  return 'fallback-and-log'
}

/**
 * Plan a large PDF generation as sequential page ranges so mobile memory limits degrade to
 * smaller passes with an explanation instead of crashing (PLAT-900 rules 1 and 2). Returns
 * inclusive 1-based ranges; empty input returns no passes.
 */
export interface PdfPass {
  from: number
  to: number
}

export const DEFAULT_MAX_PAGES_PER_PASS = 50

export function planPdfPasses(
  pageCount: number,
  maxPagesPerPass: number = DEFAULT_MAX_PAGES_PER_PASS,
): PdfPass[] {
  if (!Number.isInteger(pageCount) || pageCount <= 0) return []
  const perPass =
    Number.isInteger(maxPagesPerPass) && maxPagesPerPass > 0
      ? maxPagesPerPass
      : DEFAULT_MAX_PAGES_PER_PASS
  const passes: PdfPass[] = []
  for (let from = 1; from <= pageCount; from += perPass) {
    passes.push({ from, to: Math.min(pageCount, from + perPass - 1) })
  }
  return passes
}

/** Whether the user must be told the export degraded into passes (PLAT-900 rule 2). */
export function degradationExplanationDue(passes: readonly PdfPass[]): boolean {
  return passes.length > 1
}

/**
 * PDF text extraction must preserve logical order so Arabic and mixed-direction documents extract
 * correctly (PLAT-639 rule 4); extraction order is a property of the content stream, never of
 * visual position.
 */
export function extractionOrder(): 'logical' {
  return 'logical'
}
