/**
 * AS-BUILT (MKT-604, MKT-002, LMS-231): the certificate's print and save plan.
 *
 * The page used to call `window.print()` with no check at all, so a print set whose
 * text sits under the contrast minimum printed as it was, and the browser named the
 * saved file after the tab. This module is the one place that answers what the sheet
 * may print with and what the file is called, so the page stays a view.
 *
 * Owner modules reused, not forked: `design-tokens/print-check.ts` judges the print
 * set, `design-tokens/document-layouts.ts` holds the certificate text floor, and
 * `design-tokens/pdf-export.ts` names the file.
 */
import {
  checkPrintExport,
  type PrintCheckIssue,
  type PrintCheckPair,
  type PrintCheckResult,
} from '@learning-hub/core/design-tokens/print-check'
import {
  CERTIFICATE_MIN_PT,
  certificateTextSizes,
  resolveLayoutPrint,
  type LayoutTextSizes,
} from '@learning-hub/core/design-tokens/document-layouts'
import {
  NEUTRAL_PRINT_SET,
  PRINT_INHERIT_NOTE,
  validatePrintSet,
  type PrintSet,
} from '@learning-hub/core/design-tokens/print'
import { exportFileName } from '@learning-hub/core/design-tokens/pdf-export'

/**
 * The text roles the sheet prints with, each measured against the paper surface at the
 * body threshold. `print.rule` is left out on purpose: it draws the border and the
 * signature line, so it is decoration rather than a text block, and the neutral rule
 * (#c8c8c8 on white, 1.6:1) is meant to sit under the 3:1 a text block would need.
 */
export function certificatePrintPairs(print: PrintSet): PrintCheckPair[] {
  return [
    { token: 'print.text', fg: print['print.text'] },
    { token: 'print.muted', fg: print['print.muted'] },
    { token: 'print.accent', fg: print['print.accent'] },
  ]
}

/** The UTC day the sheet will print, as `YYYY-MM-DD`; the raw string when it is not a date. */
export function utcDay(issuedAt: string): string {
  const at = new Date(issuedAt)
  return Number.isNaN(at.getTime()) ? issuedAt : at.toISOString().slice(0, 10)
}

/**
 * What GET /api/designs says about the print set exports use, read into the two facts the
 * page needs: the set, when the applied design stores one, and whether the neutral set is
 * standing in for it.
 */
export interface AppliedPrintSet {
  print: PrintSet | null
  inherited: boolean
}

/**
 * Reads the route's answer. A payload that is not a complete set of the six roles reads as
 * "no set" rather than as a set with holes in it, so a half-written answer can never become
 * the colours a certificate prints with.
 */
export function printSetFromDesignsRoute(body: unknown): AppliedPrintSet {
  const record = (body as { print?: { print?: unknown; inherited?: unknown } } | null | undefined)
    ?.print
  const raw = record?.print
  if (!raw || typeof raw !== 'object') return { print: null, inherited: true }
  const check = validatePrintSet(raw as Record<string, unknown>)
  if (!check.ok) return { print: null, inherited: true }
  return { print: check.print, inherited: record?.inherited === true }
}

export interface CertificateExportInput {
  /** The title the sheet carries, which is also the file's name. */
  title: string
  /** The ISO date the sheet carries. */
  issuedAt: string
  /** The print set in force. Neutral unless a theme supplies its own. */
  print?: PrintSet
  /** True when the applied design carries no set, so the neutral one stands in and says so. */
  printInherited?: boolean
  /** The smallest point size the sheet prints at, so the floor can be checked. */
  smallestPt?: number
  /** Rule 7: travels with this one export and is never stored. */
  acknowledged?: boolean
  /** Fraction of non-white pixels on a rendered sample page, when one was measured. */
  sampleInkRatio?: number
}

export interface CertificateExportPlan {
  /** What the sheet may print with, after the dark-surface fallback. */
  print: PrintSet
  status: PrintCheckResult['status']
  issues: PrintCheckIssue[]
  /** True when the theme was replaced by the neutral set for this sheet. */
  fellBack: boolean
  note: string | null
  /** True when the print action may run. */
  canPrint: boolean
  /** The name the saved file takes, extension included. */
  fileName: string
  /** A browser names print-to-file after the document title, so it drops the extension. */
  documentTitle: string
  /** The sizes the layout rules allow, floored at the certificate minimum. */
  textSizes: LayoutTextSizes
  /** Set when the sheet prints smaller than the certificate floor allows. */
  floorNote: string | null
}

/**
 * Rules 1 to 7 of the print check, the certificate text floor, and the file name, in
 * one answer. Pure: the page passes the print set and the acknowledgement in, and
 * gets back everything the print button needs.
 */
export function planCertificateExport(input: CertificateExportInput): CertificateExportPlan {
  const print = input.print ?? NEUTRAL_PRINT_SET
  const pairs = certificatePrintPairs(print)
  const verdict = checkPrintExport({
    print,
    pairs,
    acknowledged: input.acknowledged,
    sampleInkRatio: input.sampleInkRatio,
  })

  // Rule 6 belongs to the layout module: a theme that fails print contrast falls back
  // to neutral for this sheet only. An acknowledged export keeps the theme as seen.
  const layout = input.acknowledged
    ? { print: verdict.effectivePrint, fellBack: false, note: null }
    : resolveLayoutPrint(print, pairs)

  const textSizes = certificateTextSizes({ titlePt: 18 })
  const smallestPt = input.smallestPt ?? 9
  const floorNote =
    smallestPt < CERTIFICATE_MIN_PT
      ? `The sheet prints its smallest text at ${smallestPt}pt, under the ${CERTIFICATE_MIN_PT}pt certificate floor.`
      : null

  // Either module can move the sheet onto white paper: the layout rule for a blocked
  // theme, the check itself for a dark surface it only warns about. Both count here.
  const fellBack = layout.fellBack || layout.print['print.surface'] !== print['print.surface']

  // The sheet prints its date in UTC (`CertificateSheet` formats with timeZone: 'UTC'),
  // so the file name has to take its day from the same instant. `exportFileName` slices a
  // string's first ten characters, which is the local day the issuer wrote: on an offset
  // date near midnight the two disagree and the saved file is named for a day the
  // certificate does not show.
  const fileName = exportFileName(input.title, utcDay(input.issuedAt))

  // Two different notes: the layout's, when a theme was moved onto white paper for this
  // sheet, and the inherit note, when there was no theme set to judge in the first place.
  const inheritNote = input.printInherited || !input.print ? PRINT_INHERIT_NOTE : null

  return {
    print: layout.print,
    status: verdict.status,
    issues: verdict.issues,
    fellBack,
    note: layout.note ?? inheritNote,
    canPrint: verdict.status !== 'blocked',
    fileName,
    documentTitle: fileName.replace(/\.pdf$/, ''),
    textSizes,
    floorNote,
  }
}

/**
 * Prints the sheet under the certificate's own name. The browser names a print-to-file
 * after the document title, so the title is swapped for the length of the call and put
 * back afterwards. Nothing is fetched, uploaded or recorded.
 */
export function printCertificateSheet(plan: CertificateExportPlan, doc: Document = document): void {
  const previous = doc.title
  doc.title = plan.documentTitle
  try {
    doc.defaultView?.print()
  } finally {
    doc.title = previous
  }
}
