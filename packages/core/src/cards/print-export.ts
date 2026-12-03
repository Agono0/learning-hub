/**
 * Exporting part of a printed sheet: what the reader typed as a sheet range, turned into the sheets
 * that will print, or into the reason nothing will.
 *
 * A learner who wants sheets 3 to 12 of a forty-sheet deck should not have to print forty sheets and
 * throw thirty away, and a range that is not on the document must not print at all - a partial print
 * that silently falls back to everything is worse than a refused one (PLAT-640 rule 2). A range
 * larger than one export pass is printed in passes, and the reader is told so rather than left with a
 * shorter document than they asked for (PLAT-900 rule 2).
 */
import {
  DEFAULT_MAX_PAGES_PER_PASS,
  degradationExplanationDue,
  planPdfPasses,
  type PdfPass,
} from '../platform-print/pdf'
import { validatePageRange } from '../platform-print/layout'

/** Why a range cannot print: nothing wrong, not a number, or a range the document does not have. */
export type SheetRangeProblem = 'ok' | 'not-a-number' | 'out-of-range' | 'no-sheets'

export interface SheetExportPlan {
  /** Whether these sheets can print as asked (PLAT-640 rule 2). */
  valid: boolean
  problem: SheetRangeProblem
  /** 1-based inclusive sheet range. Both 1 when there is nothing to print. */
  from: number
  to: number
  /** Sheets the export carries; 0 when the range is unusable. */
  sheets: number
  /** The passes the export runs in, `DEFAULT_MAX_PAGES_PER_PASS` sheets each unless told otherwise. */
  passes: PdfPass[]
  /** Whether the reader must be told the export was split into passes (PLAT-900 rule 2). */
  explainsPasses: boolean
}

/** A field the reader left empty means the edge of the document, not zero. */
function readSheet(raw: string, fallback: number): number {
  const trimmed = raw.trim()
  if (trimmed.length === 0) return fallback
  if (!/^\d+$/.test(trimmed)) return Number.NaN
  return Number(trimmed)
}

/**
 * Plan the export of `totalSheets` for the range the reader typed. Empty fields mean the whole
 * document, so a sheet with nothing typed in it prints as it always did.
 */
export function planSheetExport(
  totalSheets: number,
  fromRaw: string,
  toRaw: string,
  maxSheetsPerPass: number = DEFAULT_MAX_PAGES_PER_PASS,
): SheetExportPlan {
  const nothing = (problem: SheetRangeProblem): SheetExportPlan => ({
    valid: false,
    problem,
    from: 1,
    to: 1,
    sheets: 0,
    passes: [],
    explainsPasses: false,
  })

  if (!Number.isInteger(totalSheets) || totalSheets <= 0) return nothing('no-sheets')

  const from = readSheet(fromRaw, 1)
  const to = readSheet(toRaw, totalSheets)
  if (Number.isNaN(from) || Number.isNaN(to)) return nothing('not-a-number')
  if (!validatePageRange(from, to, totalSheets).valid) return nothing('out-of-range')

  const sheets = to - from + 1
  const passes = planPdfPasses(sheets, maxSheetsPerPass)
  return {
    valid: true,
    problem: 'ok',
    from,
    to,
    sheets,
    passes,
    explainsPasses: degradationExplanationDue(passes),
  }
}
