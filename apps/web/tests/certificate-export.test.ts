/**
 * The certificate's print plan as pure functions (spec MKT-604 rules 1 to 7, MKT-002,
 * LMS-231). The page had no check at all before this: it called `window.print()` and
 * the browser named the file after the tab.
 *
 * What this file can prove: the mapping from the sheet's print roles to the check's
 * pairs, the contrast and dark-surface verdicts, the neutral fallback, the per-copy
 * acknowledgement, the certificate text floor, the file name, and that printing swaps
 * the document title and puts it back. What it cannot prove: that the browser renders
 * the sheet as it looks on screen, that a printer honours it, or any real ink coverage
 * - happy-dom has no layout and no print engine, and the ink ratio here is a number
 * passed in, not a measurement.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NEUTRAL_PRINT_SET, type PrintSet } from '@learning-hub/core/design-tokens/print'
import { BODY_MIN_CONTRAST } from '@learning-hub/core/design-tokens/print-check'
import { CERTIFICATE_MIN_PT } from '@learning-hub/core/design-tokens/document-layouts'
import {
  certificatePrintPairs,
  planCertificateExport,
  printCertificateSheet,
  printSetFromDesignsRoute,
  utcDay,
} from '@/lib/certificate-export'

/** A theme that prints body text too light to read on paper. */
const LOW_CONTRAST: PrintSet = {
  ...NEUTRAL_PRINT_SET,
  'print.text': '#cccccc',
}

/**
 * A dark theme whose own text clears contrast on its dark surface, so the only thing
 * the check objects to is the surface itself.
 */
const DARK: PrintSet = {
  ...NEUTRAL_PRINT_SET,
  'print.surface': '#101010',
  'print.text': '#f5f5f5',
  'print.muted': '#d0d0d0',
  'print.accent': '#9db4ff',
}

const TITLE = 'Advanced Type Systems'
const ISSUED = '2026-03-04T10:00:00.000Z'

describe('certificatePrintPairs', () => {
  it('measures the four roles the sheet prints with, against the paper surface', () => {
    const pairs = certificatePrintPairs(NEUTRAL_PRINT_SET)
    expect(pairs.map((p) => p.token)).toEqual(['print.text', 'print.muted', 'print.accent'])
    expect(pairs[0].fg).toBe(NEUTRAL_PRINT_SET['print.text'])
    // No pair pins its own background: each is judged against the print surface.
    expect(pairs.every((p) => p.bg === undefined)).toBe(true)
  })

  it('judges every pair at the body threshold and leaves the decorative rule out', () => {
    const pairs = certificatePrintPairs(NEUTRAL_PRINT_SET)
    expect(pairs.every((p) => p.large === undefined)).toBe(true)
    expect(pairs.map((p) => p.token)).not.toContain('print.rule')
  })

  it('follows the set it is given rather than the neutral default', () => {
    const pairs = certificatePrintPairs(LOW_CONTRAST)
    expect(pairs[0].fg).toBe('#cccccc')
  })
})

describe('planCertificateExport', () => {
  it('judges the set the applied design stores, which is what the page hands it', () => {
    // The page reads GET /api/designs, parses it with printSetFromDesignsRoute, and passes
    // the result in. This is that call with a theme whose body text is too light for paper,
    // so it is the page's own behaviour and not a rule that only bites in a test.
    const applied = printSetFromDesignsRoute({ print: { print: LOW_CONTRAST, inherited: false } })
    const plan = planCertificateExport({
      title: TITLE,
      issuedAt: ISSUED,
      acknowledged: false,
      print: applied.print ?? undefined,
      printInherited: applied.inherited,
    })
    expect(applied.inherited).toBe(false)
    expect(plan.status).toBe('blocked')
    expect(plan.canPrint).toBe(false)
    expect(plan.issues.find((i) => i.code === 'contrast')?.token).toBe('print.text')
  })

  it('says the neutral set is standing in when no design is applied', () => {
    const applied = printSetFromDesignsRoute({
      print: { print: NEUTRAL_PRINT_SET, inherited: true, note: 'no set', printVersion: 0 },
    })
    const plan = planCertificateExport({
      title: TITLE,
      issuedAt: ISSUED,
      print: applied.print ?? undefined,
      printInherited: applied.inherited,
    })
    expect(applied.inherited).toBe(true)
    expect(plan.print).toEqual(NEUTRAL_PRINT_SET)
    expect(plan.canPrint).toBe(true)
    expect(plan.note).toContain('neutral print set')
  })

  it('lets the neutral set print, with no issues and no fallback', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })
    expect(plan.status).toBe('ok')
    expect(plan.canPrint).toBe(true)
    expect(plan.issues).toEqual([])
    expect(plan.fellBack).toBe(false)
    expect(plan.print).toEqual(NEUTRAL_PRINT_SET)
  })

  it('blocks a print set whose body text is under the contrast minimum, and names the token', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED, print: LOW_CONTRAST })
    expect(plan.status).toBe('blocked')
    expect(plan.canPrint).toBe(false)
    const issue = plan.issues.find((i) => i.code === 'contrast')
    expect(issue?.severity).toBe('block')
    expect(issue?.token).toBe('print.text')
    expect(issue?.ratio).toBeLessThan(BODY_MIN_CONTRAST)
    expect(issue?.fix).toContain('print.text')
  })

  it('prints a blocked theme on the neutral white surface, leaving the theme itself alone', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED, print: LOW_CONTRAST })
    expect(plan.fellBack).toBe(true)
    expect(plan.note).toContain('neutral print set')
    expect(plan.print).toEqual(NEUTRAL_PRINT_SET)
    // The input set is not mutated: the fallback belongs to this sheet only.
    expect(LOW_CONTRAST['print.text']).toBe('#cccccc')
  })

  it('lets an acknowledged copy through, keeping the theme as it is', () => {
    const plan = planCertificateExport({
      title: TITLE,
      issuedAt: ISSUED,
      print: LOW_CONTRAST,
      acknowledged: true,
    })
    expect(plan.status).toBe('warn')
    expect(plan.canPrint).toBe(true)
    expect(plan.fellBack).toBe(false)
    expect(plan.print['print.text']).toBe('#cccccc')
    expect(plan.issues.some((i) => i.code === 'acknowledgement')).toBe(true)
  })

  it('warns on a dark surface and falls back to white paper', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED, print: DARK })
    expect(plan.status).toBe('warn')
    expect(plan.canPrint).toBe(true)
    expect(plan.fellBack).toBe(true)
    expect(plan.print['print.surface']).toBe(NEUTRAL_PRINT_SET['print.surface'])
    // The surface moved to white paper and the theme's light text moved with it: a
    // near-white title on white paper is the bug this fallback exists to stop.
    expect(plan.print['print.text']).toBe(NEUTRAL_PRINT_SET['print.text'])
    expect(plan.issues.some((i) => i.code === 'dark-surface')).toBe(true)
  })

  it('warns on a page that is more than 40 percent ink', () => {
    const plan = planCertificateExport({
      title: TITLE,
      issuedAt: ISSUED,
      sampleInkRatio: 0.55,
    })
    expect(plan.status).toBe('warn')
    expect(plan.canPrint).toBe(true)
    expect(plan.issues.find((i) => i.code === 'ink')?.message).toContain('55 percent')
  })

  it('names the saved file after the title and the issue date', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })
    expect(plan.fileName).toBe('Advanced-Type-Systems--2026-03-04.pdf')
    expect(plan.documentTitle).toBe('Advanced-Type-Systems--2026-03-04')
  })

  it('names the file for the day the sheet prints, not the day the issuer wrote', () => {
    // 00:30 on the 5th at +02:00 is 22:30 on the 4th in UTC, and the sheet prints its
    // date in UTC. A name sliced from the string would say the 5th for a certificate
    // that reads the 4th.
    const plan = planCertificateExport({
      title: TITLE,
      issuedAt: '2026-03-05T00:30:00+02:00',
    })
    expect(plan.fileName).toBe('Advanced-Type-Systems--2026-03-04.pdf')
    expect(utcDay('2026-03-05T00:30:00+02:00')).toBe('2026-03-04')
    // A UTC timestamp is unchanged by the rule.
    expect(utcDay(ISSUED)).toBe('2026-03-04')
  })

  it('keeps the name usable when the date is not a date', () => {
    expect(utcDay('not-a-date')).toBe('not-a-date')
    expect(planCertificateExport({ title: TITLE, issuedAt: 'not-a-date' }).fileName).toBe(
      'Advanced-Type-Systems--not-a-date.pdf',
    )
  })

  it('strips the characters a file system refuses, and never returns an empty name', () => {
    const plan = planCertificateExport({ title: 'A/B: "C"?', issuedAt: ISSUED })
    expect(plan.fileName).toBe('AB-C--2026-03-04.pdf')
    expect(planCertificateExport({ title: '   ', issuedAt: ISSUED }).fileName).toBe(
      'document--2026-03-04.pdf',
    )
  })

  it('flags a sheet that prints under the certificate text floor', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })
    expect(plan.floorNote).toContain(`${CERTIFICATE_MIN_PT}pt`)
    expect(
      planCertificateExport({ title: TITLE, issuedAt: ISSUED, smallestPt: 12 }).floorNote,
    ).toBe(null)
  })

  it('reads a complete set from the route and keeps its values', () => {
    const applied = printSetFromDesignsRoute({
      print: { print: DARK, inherited: false, note: null, printVersion: 2 },
    })
    expect(applied.print).toEqual(DARK)
    expect(applied.inherited).toBe(false)
  })

  it('reads a payload with a role missing as no set at all, never as a set with a hole', () => {
    const partial = { ...NEUTRAL_PRINT_SET } as Partial<PrintSet>
    delete partial['print.code-bg']
    expect(printSetFromDesignsRoute({ print: { print: partial, inherited: false } })).toEqual({
      print: null,
      inherited: true,
    })
  })

  it('reads an unknown role, a wrong value type and a missing answer as no set', () => {
    expect(
      printSetFromDesignsRoute({ print: { print: { ...NEUTRAL_PRINT_SET, extra: '#000000' } } }),
    ).toEqual({ print: null, inherited: true })
    expect(
      printSetFromDesignsRoute({ print: { print: { ...NEUTRAL_PRINT_SET, 'print.text': 5 } } }),
    ).toEqual({ print: null, inherited: true })
    expect(printSetFromDesignsRoute(undefined)).toEqual({ print: null, inherited: true })
    expect(printSetFromDesignsRoute({})).toEqual({ print: null, inherited: true })
  })

  it('floors the layout text sizes at the certificate minimum', () => {
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })
    expect(plan.textSizes.titlePt).toBeGreaterThanOrEqual(CERTIFICATE_MIN_PT)
    expect(plan.textSizes.bodyPt).toBe(CERTIFICATE_MIN_PT)
    expect(plan.textSizes.verificationCodeIsText).toBe(true)
  })
})

/**
 * A document stand-in. This file runs in the node environment, so the real `document`
 * does not exist; the function takes the document it prints, which is what makes the
 * title swap testable without a DOM at all.
 */
function stubDocument(title = 'Learning Hub') {
  const printed: string[] = []
  const doc = {
    title,
    defaultView: {
      print: () => {
        printed.push(doc.title)
      },
    },
  }
  return { doc: doc as unknown as Document, printed, raw: doc }
}

describe('printCertificateSheet', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('prints under the certificate name and puts the page title back', () => {
    const { doc, printed, raw } = stubDocument()
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })

    printCertificateSheet(plan, doc)

    expect(printed).toEqual(['Advanced-Type-Systems--2026-03-04'])
    expect(raw.title).toBe('Learning Hub')
  })

  it('puts the title back even when the print call throws', () => {
    const { doc, raw } = stubDocument()
    ;(doc.defaultView as unknown as { print: () => void }).print = () => {
      throw new Error('print cancelled')
    }
    const plan = planCertificateExport({ title: TITLE, issuedAt: ISSUED })

    expect(() => printCertificateSheet(plan, doc)).toThrow('print cancelled')
    expect(raw.title).toBe('Learning Hub')
  })
})
