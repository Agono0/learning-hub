/**
 * CNV-007: the conversion report on the item. It lists only the kinds with a count, most lost first,
 * shows a single line for a clean capture, offers the stored source, and never blocks reading
 * (spec 17.09).
 */
import { lossesByKind, type ConversionState, type LossKind, type LossList } from './loss'

export const LOSS_WORD_KEYS: Record<LossKind, string> = {
  link: 'capture.conversion.loss.link',
  image: 'capture.conversion.loss.image',
  table: 'capture.conversion.loss.table',
  table_header_guess: 'capture.conversion.loss.tableHeaderGuess',
  table_span: 'capture.conversion.loss.tableSpan',
  table_too_large: 'capture.conversion.loss.tableTooLarge',
  nested_table: 'capture.conversion.loss.nestedTable',
  ordered_list: 'capture.conversion.loss.orderedList',
  nested_list: 'capture.conversion.loss.nestedList',
  list_style: 'capture.conversion.loss.listStyle',
  list_depth: 'capture.conversion.loss.listDepth',
  footnote: 'capture.conversion.loss.footnote',
  math: 'capture.conversion.loss.math',
  video: 'capture.conversion.loss.video',
  unknown_tag: 'capture.conversion.loss.unknownTag',
  large_code: 'capture.conversion.loss.largeCode',
}

export interface ReportInput {
  state: ConversionState
  losses: LossList
  sourceChars: number
  textChars: number
  hasSnapshot: boolean
  dismissed: boolean
}

export interface ReportLine {
  kind: LossKind
  count: number
  template: string
}

export interface ConversionReport {
  show: boolean
  state: ConversionState
  collapsed: boolean
  count: number
  lines: ReportLine[]
  fullLine: string | null
  stateLine: string | null
  counts: { sourceChars: number; textChars: number }
  offerOpenSource: boolean
  openSourceTemplate: string
  dismissible: true
  modal: false
}

/** Rules 1 to 7: the shape the detail panel renders, and nothing it stores. */
export function conversionReport(input: ReportInput): ConversionReport {
  const lines = lossesByKind(input.losses).map((entry) => ({
    kind: entry.kind,
    count: entry.count,
    template: LOSS_WORD_KEYS[entry.kind],
  }))
  const clean = lines.length === 0
  // Rule 3 is about a clean capture, not about an empty list. A capture is degraded when under 40
  // percent of its text survived (loss.ts rule 5), and a page the converter could not read leaves
  // that verdict with no entry per dropped construct, so an empty list with state `degraded` still
  // lost most of the page: it gets the plain sentence that parts were not kept, never the claim that
  // the page converted fully.
  const fullLine = clean && input.state === 'clean' ? 'capture.conversion.convertedFully' : null
  const stateLine = clean && input.state !== 'clean' ? 'capture.conversion.notFullyKept' : null
  return {
    show: !input.dismissed,
    state: input.state,
    collapsed: true,
    count: lines.reduce((sum, line) => sum + line.count, 0),
    lines,
    fullLine,
    stateLine,
    counts: { sourceChars: input.sourceChars, textChars: input.textChars },
    offerOpenSource: input.hasSnapshot,
    openSourceTemplate: input.hasSnapshot
      ? 'capture.conversion.openSource'
      : 'capture.conversion.noSnapshot',
    dismissible: true,
    modal: false,
  }
}

/** Rule 7: dismissing hides the report for that item and leaves the stored loss data alone. */
export function dismissReport(losses: LossList): { dismissed: true; losses: LossList } {
  return { dismissed: true, losses: { ...losses } }
}
