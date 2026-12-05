/** Certificate and report layout rules (MKT-603). */
import { describe, expect, it } from 'vitest'
import {
  BRANDING_MAX_BYTES,
  CERTIFICATE_FIELDS,
  CERTIFICATE_MIN_PT,
  DOCUMENT_LAYOUTS,
  REPORT_FIELDS,
  certificateTextSizes,
  layoutSpec,
  missingLayoutContent,
  resolveLayoutPrint,
  validateBranding,
} from '../src/design-tokens/document-layouts'
import { NEUTRAL_PRINT_SET } from '../src/design-tokens/print'

describe('the branding slot', () => {
  it('takes one PNG or SVG and hands the image back', () => {
    const png = validateBranding({ byteSize: 10_000, mimeType: 'image/png' })
    const svg = validateBranding({ byteSize: 2_000, mimeType: 'image/svg+xml' })
    expect(png).toEqual({ ok: true, image: { byteSize: 10_000, mimeType: 'image/png' } })
    expect(svg.ok).toBe(true)
  })

  it('takes an image at the 1 MB limit and refuses one byte over it', () => {
    expect(validateBranding({ byteSize: BRANDING_MAX_BYTES, mimeType: 'image/png' }).ok).toBe(true)
    const over = validateBranding({ byteSize: BRANDING_MAX_BYTES + 1, mimeType: 'image/png' })
    expect(over.ok).toBe(false)
    if (!over.ok) {
      expect(over.code).toBe('too-large')
      expect(over.message).toBe('The branding image is 1024 KB, over the 1 MB limit.')
    }
  })

  it('names the type it will not print', () => {
    const gif = validateBranding({ byteSize: 10_000, mimeType: 'image/gif' })
    expect(gif.ok).toBe(false)
    if (!gif.ok) {
      expect(gif.code).toBe('bad-type')
      expect(gif.message).toBe('The branding slot takes PNG or SVG, not image/gif.')
    }
  })

  it('asks for an image when the slot is empty', () => {
    const missing = validateBranding(undefined)
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.message).toBe('A branding image is required.')
  })
})

describe('certificate text sizes', () => {
  it('never drops the title or the body under the 11 pt floor', () => {
    const small = certificateTextSizes({ titlePt: 8 })
    expect(small.titlePt).toBe(CERTIFICATE_MIN_PT)
    expect(small.bodyPt).toBe(CERTIFICATE_MIN_PT)
    expect(certificateTextSizes({ titlePt: 28 }).bodyPt).toBe(CERTIFICATE_MIN_PT)
  })

  it('puts the recipient under the title, two points down by default', () => {
    const sizes = certificateTextSizes({ titlePt: 28 })
    expect(sizes.recipientPt).toBe(26)
    expect(certificateTextSizes({ titlePt: 20, recipientPt: 12 }).recipientPt).toBe(12)
  })

  it('pulls an oversized recipient back to the title and a small one up to the floor', () => {
    expect(certificateTextSizes({ titlePt: 20, recipientPt: 30 }).recipientPt).toBe(20)
    expect(certificateTextSizes({ titlePt: 20, recipientPt: 6 }).recipientPt).toBe(
      CERTIFICATE_MIN_PT,
    )
  })

  it('keeps the verification code as left-to-right text', () => {
    const sizes = certificateTextSizes({ titlePt: 24 })
    expect(sizes.verificationCodeIsText).toBe(true)
    expect(sizes.verificationCodeDirection).toBe('ltr')
  })
})

describe('the layout spec', () => {
  it('fixes the fields and slots of both layouts, so a theme styles and cannot restructure', () => {
    expect(DOCUMENT_LAYOUTS).toEqual(['certificate', 'report'])
    const certificate = layoutSpec('certificate')
    expect(certificate.fields).toEqual([...CERTIFICATE_FIELDS])
    expect(certificate.slots).toEqual(['signature', 'verificationCode', 'branding'])
    const report = layoutSpec('report')
    expect(report.fields).toEqual([...REPORT_FIELDS])
    expect(report.slots).toEqual(['chart', 'branding'])
  })

  it('generates on demand, mirrors for RTL, and drops a branding image it will not print', () => {
    for (const layout of DOCUMENT_LAYOUTS) {
      expect(layoutSpec(layout).storedAsFile).toBe(false)
      expect(layoutSpec(layout).rtlMirrored).toBe(true)
      expect(layoutSpec(layout).branding).toBeNull()
    }
    const branded = layoutSpec('certificate', { byteSize: 4_000, mimeType: 'image/png' })
    expect(branded.branding).toEqual({ byteSize: 4_000, mimeType: 'image/png' })
    const refused = layoutSpec('certificate', { byteSize: 4_000, mimeType: 'image/gif' })
    expect(refused.branding).toBeNull()
  })
})

describe('the print set these layouts use', () => {
  it('moves a theme that fails print contrast onto the neutral set and says so', () => {
    const resolution = resolveLayoutPrint({ ...NEUTRAL_PRINT_SET }, [
      { token: 'print.text', fg: '#f2f2f2' },
    ])
    expect(resolution.fellBack).toBe(true)
    expect(resolution.print).toEqual(NEUTRAL_PRINT_SET)
    expect(resolution.note).toBe(
      'This theme fails print contrast, so the certificate and report use the neutral print set.',
    )
  })

  it('keeps a theme that passes, with no note', () => {
    const print = { ...NEUTRAL_PRINT_SET, 'print.accent': '#1f4fbf' }
    const resolution = resolveLayoutPrint(print, [{ token: 'print.text', fg: '#1a1a1a' }])
    expect(resolution.fellBack).toBe(false)
    expect(resolution.print).toEqual(print)
    expect(resolution.note).toBeNull()
  })

  it('moves a dark surface onto white paper with ink on it, not a contrast failure', () => {
    const dark = { ...NEUTRAL_PRINT_SET, 'print.surface': '#12151d', 'print.text': '#f5f5f5' }
    const resolution = resolveLayoutPrint(dark, [
      { token: 'print.text', fg: '#f5f5f5', bg: '#12151d' },
    ])
    expect(resolution.fellBack).toBe(true)
    expect(resolution.print['print.surface']).toBe(NEUTRAL_PRINT_SET['print.surface'])
    // Light text clears contrast on a dark surface, so the verdict is a warning; the text
    // still moves to ink, because it is now printing on white paper.
    expect(resolution.print['print.text']).toBe(NEUTRAL_PRINT_SET['print.text'])
    expect(resolution.note).toBeNull()
  })
})

describe('required content before generation', () => {
  it('lists the certificate fields with no text, treating whitespace as none', () => {
    expect(
      missingLayoutContent('certificate', {
        title: 'Certificate',
        recipientName: '  ',
        courseName: '',
        issuedOn: '2026-12-03',
        signatureLine: 'A. Mohamed',
        verificationCode: '\t',
      }),
    ).toEqual(['recipientName', 'courseName', 'verificationCode'])
  })

  it('calls a summary strip with no text at all missing', () => {
    const base = {
      header: 'Week 3',
      chartSlot: 'chart',
      table: { columns: ['Learner'], rows: [['Ahmed']] },
      dateRange: '1-7 Dec',
    }
    expect(
      missingLayoutContent('report', {
        ...base,
        summaryNumbers: [
          { label: '  ', value: '' },
          { label: '', value: ' ' },
        ],
      }),
    ).toEqual(['summaryNumbers'])
    expect(
      missingLayoutContent('report', {
        ...base,
        summaryNumbers: [
          { label: 'Learners', value: '42' },
          { label: '', value: '' },
        ],
      }),
    ).toEqual([])
  })

  it('calls a table with no text in any cell missing', () => {
    const base = {
      header: 'Week 3',
      summaryNumbers: [{ label: 'Learners', value: '42' }],
      chartSlot: 'chart',
      dateRange: '1-7 Dec',
    }
    expect(
      missingLayoutContent('report', {
        ...base,
        table: { columns: ['Learner', 'Score'], rows: [['', ' ']] },
      }),
    ).toEqual(['table'])
    expect(
      missingLayoutContent('report', {
        ...base,
        table: { columns: ['Learner', 'Score'], rows: [['Ahmed', '']] },
      }),
    ).toEqual([])
    expect(missingLayoutContent('report', { ...base, table: { columns: [], rows: [] } })).toEqual([
      'table',
    ])
    expect(
      missingLayoutContent('report', {
        ...base,
        table: { columns: ['Learner', 'Score'], rows: [] },
      }),
    ).toEqual(['table'])
  })

  it('lists every report field when the content is empty', () => {
    expect(missingLayoutContent('report', {})).toEqual([...REPORT_FIELDS])
  })
})
