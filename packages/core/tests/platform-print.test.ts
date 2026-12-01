import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MAX_PAGES_PER_PASS,
  MIN_SCALE_FLOOR,
  PRINT_HIDDEN_REGIONS,
  PRINT_TELEMETRY_FORBIDDEN_FIELDS,
  cancelCleanup,
  canPrintContent,
  chooseDestination,
  decideOfflinePrint,
  defaultPaperSize,
  degradationExplanationDue,
  extractionOrder,
  failedImageOutput,
  fontEmbeddingDecision,
  handleVanishedPrinter,
  isForbiddenTelemetryField,
  missingGlyphHandling,
  onAppBackgrounded,
  onAppQuit,
  pageBreakPolicy,
  planPdfPasses,
  planPrintBody,
  planScaling,
  planSelectionPrint,
  printPath,
  printTelemetryRecord,
  printTheme,
  printsInOutput,
  pruneRememberedPrinters,
  sanitizePdfMetadata,
  validatePageRange,
} from '../src/platform-print'

describe('pipeline', () => {
  it('uses the platform print path everywhere, never a bundled engine (PLAT-250, PLAT-252)', () => {
    expect(printPath('desktop')).toBe('system-dialog')
    expect(printPath('web')).toBe('browser-print')
    expect(printPath('android')).toBe('platform-sheet')
    expect(printPath('ios')).toBe('platform-sheet')
  })

  it('defaults to save-as-PDF with no printer and routes vanished printers to the OS', () => {
    expect(chooseDestination(true)).toBe('printer')
    expect(chooseDestination(false)).toBe('save-as-pdf')
    expect(handleVanishedPrinter()).toBe('os-error')
  })

  it('prunes remembered printers without substituting (PLAT-635 rule 3, PLAT-898 rule 3)', () => {
    expect(pruneRememberedPrinters(['a', 'b', 'c'], ['b'])).toEqual(['b'])
    expect(pruneRememberedPrinters([], ['b'])).toEqual([])
  })

  it('cancels leave nothing behind except OS-owned spool jobs (PLAT-251, PLAT-634)', () => {
    expect(cancelCleanup('dialog')).toEqual({
      removeTempFiles: false,
      removePartialFile: false,
      cancelSpoolJob: false,
    })
    expect(cancelCleanup('rendering').removeTempFiles).toBe(true)
    expect(cancelCleanup('exporting').removePartialFile).toBe(true)
    expect(cancelCleanup('spooled').cancelSpoolJob).toBe(false)
  })

  it('app quit cancels rendering but never spooled jobs; backgrounding cancels nothing', () => {
    expect(onAppQuit('rendering')).toBe('cancel-render')
    expect(onAppQuit('spooled')).toBe('leave-to-os')
    expect(onAppBackgrounded()).toBe('continue')
  })

  it('prints local content offline and explains cloud-only content (PLAT-903)', () => {
    expect(decideOfflinePrint({ local: true })).toBe('print')
    expect(decideOfflinePrint({ local: false })).toBe('explain-cloud-only')
  })

  it('never prints locked content without unlock (PLAT-638 rule 4, PLAT-904 rule 4)', () => {
    expect(canPrintContent({ locked: true }, false)).toBe(false)
    expect(canPrintContent({ locked: true }, true)).toBe(true)
    expect(canPrintContent({ locked: false }, false)).toBe(true)
  })
})

describe('layout', () => {
  it('hides UI chrome from print output (PLAT-250 rule 2)', () => {
    for (const region of PRINT_HIDDEN_REGIONS) {
      expect(printsInOutput(region)).toBe(false)
    }
    expect(printsInOutput('item-card')).toBe(true)
    expect(printsInOutput('article-body')).toBe(true)
  })

  it('keeps cards, headings, rows and list headers intact across pages (PLAT-250, PLAT-899)', () => {
    expect(pageBreakPolicy()).toEqual({
      avoidInsideCard: true,
      repeatListHeaders: true,
      keepHeadingWithNext: true,
      avoidInsideTableRow: true,
    })
  })

  it('always prints in a light theme (PLAT-253 rule 4, PLAT-899 rule 4)', () => {
    expect(printTheme()).toBe('light')
  })

  it('prints a named empty state, never a blank page (PLAT-253 rule 1)', () => {
    expect(planPrintBody(0).kind).toBe('empty-state')
    expect(planPrintBody(3)).toEqual({ kind: 'content', pageCount: 3 })
  })

  it('renders failed images as placeholder boxes with alt text (PLAT-253 rule 3)', () => {
    expect(failedImageOutput('diagram')).toEqual({ kind: 'placeholder', altText: 'diagram' })
  })

  it('defaults paper size by locale (PLAT-637 rule 3)', () => {
    expect(defaultPaperSize('en-US')).toBe('letter')
    expect(defaultPaperSize('fr-CA')).toBe('letter')
    expect(defaultPaperSize('ar-EG')).toBe('a4')
    expect(defaultPaperSize('de-DE')).toBe('a4')
    expect(defaultPaperSize(null)).toBe('a4')
    expect(defaultPaperSize('en')).toBe('a4')
  })

  it('fits, shrinks or paginates without silent clipping (PLAT-637 rules 1 and 2)', () => {
    expect(planScaling(500, 800)).toEqual({ action: 'fit' })
    expect(planScaling(1000, 800)).toEqual({ action: 'shrink', scale: 0.8 })
    expect(planScaling(1000, 400)).toEqual({ action: 'paginate' })
    expect(planScaling(1000, 0)).toEqual({ action: 'fit' })
    expect(MIN_SCALE_FLOOR).toBe(0.5)
  })

  it('validates page ranges before printing (PLAT-640 rule 2)', () => {
    expect(validatePageRange(1, 3, 5).valid).toBe(true)
    expect(validatePageRange(2, 2, 5).valid).toBe(true)
    for (const bad of [
      [0, 3, 5],
      [4, 3, 5],
      [1, 6, 5],
      [1.5, 3, 5],
      [1, 3, 0],
    ] as const) {
      expect(validatePageRange(bad[0], bad[1], bad[2]).valid).toBe(false)
    }
  })

  it('prints exactly the selection with collapsed sections and attachment references', () => {
    expect(planSelectionPrint({})).toEqual({
      includeSelectionOnly: true,
      expandCollapsed: false,
      embedAttachments: false,
    })
    expect(planSelectionPrint({ expandCollapsed: true, embedAttachments: true })).toEqual({
      includeSelectionOnly: true,
      expandCollapsed: true,
      embedAttachments: true,
    })
  })
})

describe('pdf', () => {
  it('strips author and device identifiers from metadata (PLAT-251, PLAT-638, PLAT-900)', () => {
    const meta = sanitizePdfMetadata(
      { title: 'Chapter 4', author: 'Ag', deviceId: 'xyz', producer: 'lib' },
      '2026-12-01T00:00:00.000Z',
    )
    expect(meta).toEqual({
      title: 'Chapter 4',
      creator: 'Learning Hub',
      creationDate: '2026-12-01T00:00:00.000Z',
    })
    expect(JSON.stringify(meta)).not.toContain('Ag')
    expect(JSON.stringify(meta)).not.toContain('xyz')
    expect(sanitizePdfMetadata({}, 'd').title).toBe('Untitled')
  })

  it('embeds licensed fonts and blocks unlicensed ones (PLAT-636 rules 1 and 2)', () => {
    expect(fontEmbeddingDecision({ embeddableLicense: true })).toBe('embed-subset')
    expect(fontEmbeddingDecision({ embeddableLicense: false })).toBe('block-unlicensed')
    expect(missingGlyphHandling()).toBe('fallback-and-log')
  })

  it('plans large exports as bounded passes with an explanation (PLAT-900 rules 1 and 2)', () => {
    expect(planPdfPasses(0)).toEqual([])
    expect(planPdfPasses(-3)).toEqual([])
    expect(planPdfPasses(10)).toEqual([{ from: 1, to: 10 }])
    const passes = planPdfPasses(120, 50)
    expect(passes).toEqual([
      { from: 1, to: 50 },
      { from: 51, to: 100 },
      { from: 101, to: 120 },
    ])
    expect(degradationExplanationDue(passes)).toBe(true)
    expect(degradationExplanationDue(planPdfPasses(10))).toBe(false)
    expect(DEFAULT_MAX_PAGES_PER_PASS).toBe(50)
    expect(planPdfPasses(10, 0)).toEqual([{ from: 1, to: 10 }])
  })

  it('extracts PDF text in logical order (PLAT-639 rule 4)', () => {
    expect(extractionOrder()).toBe('logical')
  })
})

describe('telemetry', () => {
  it('records success and page counts only (PLAT-905 rule 1)', () => {
    expect(printTelemetryRecord({ success: true, pageCount: 4, platform: 'web' })).toEqual({
      success: true,
      pageCount: 4,
      platform: 'web',
    })
    expect(printTelemetryRecord({ success: false, pageCount: -2, platform: 'web' }).pageCount).toBe(
      0,
    )
  })

  it('rejects content, titles and printer names (PLAT-905 rules 1 and 4)', () => {
    for (const field of PRINT_TELEMETRY_FORBIDDEN_FIELDS) {
      expect(isForbiddenTelemetryField(field)).toBe(true)
    }
    expect(isForbiddenTelemetryField('success')).toBe(false)
    expect(isForbiddenTelemetryField('pageCount')).toBe(false)
  })
})
