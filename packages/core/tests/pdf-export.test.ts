/** PDF export mapping and certificate/report layouts (MKT-602, MKT-603). */
import { describe, expect, it } from 'vitest'
import {
  EXPORT_FROM_BITMAP,
  IMAGE_DOWNSAMPLE_BYTES,
  LOCAL_EXPORT_LIMIT_BYTES,
  PDF_TEXT_SELECTABLE,
  PRINT_IMAGE_DPI,
  embedFonts,
  exportEvent,
  exportFileName,
  exportMetadata,
  exportRunner,
  mapLinks,
  planImages,
} from '../src/design-tokens/pdf-export'
import {
  BRANDING_MAX_BYTES,
  CERTIFICATE_MIN_PT,
  certificateTextSizes,
  layoutSpec,
  missingLayoutContent,
  resolveLayoutPrint,
  validateBranding,
} from '../src/design-tokens/document-layouts'
import { NEUTRAL_PRINT_SET } from '../src/design-tokens/print'

describe('pdf export mapping', () => {
  it('builds title--YYYY-MM-DD.pdf and strips unsafe characters', () => {
    expect(exportFileName('Week 3: Algebra/Review', '2026-12-01T10:00:00Z')).toBe(
      'Week-3-AlgebraReview--2026-12-01.pdf',
    )
    expect(exportFileName('  spaced  out  ', new Date('2026-01-09T00:00:00Z'))).toBe(
      'spaced-out--2026-01-09.pdf',
    )
  })

  it('falls back to a usable stem and drops bidi controls', () => {
    expect(exportFileName('///', '2026-12-01')).toBe('document--2026-12-01.pdf')
    expect(exportFileName('\u202eعنوان\u202c', '2026-12-01')).toBe('عنوان--2026-12-01.pdf')
  })

  it('carries title, author, locale and app version', () => {
    const meta = exportMetadata({
      title: ' Algebra ',
      displayName: ' Ahmed Mohamed ',
      locale: 'ar-EG',
      appVersion: '1.4.2',
    })
    expect(meta).toEqual({
      title: 'Algebra',
      author: 'Ahmed Mohamed',
      locale: 'ar-EG',
      appVersion: '1.4.2',
    })
  })

  it('fails the export when a font cannot be embedded instead of substituting', () => {
    const failed = embedFonts([
      { stack: 'latin', family: 'Inter', embeddable: true },
      { stack: 'latin', family: 'Source Sans 3', embeddable: false },
    ])
    expect(failed.ok).toBe(false)
    if (!failed.ok) {
      expect(failed.code).toBe('font-not-embeddable')
      expect(failed.family).toBe('Source Sans 3')
      expect(failed.message).toContain('instead of substituting')
    }
    const ok = embedFonts([{ stack: 'arabic', family: 'Noto Naskh Arabic', embeddable: true }])
    expect(ok.ok).toBe(true)
  })

  it('maps internal links to anchors, external to urls and counts dropped targets', () => {
    const result = mapLinks([
      { href: '#summary' },
      { href: 'https://example.org/lesson' },
      { href: '#removed-section', targetRemoved: true },
      { href: 'https://example.org/gone', targetRemoved: true },
    ])
    expect(result.anchors).toEqual(['summary'])
    expect(result.urls).toEqual(['https://example.org/lesson'])
    expect(result.droppedCount).toBe(2)
    expect(result.warning).toContain('2 links')
  })

  it('downsamples only the export copy of images over 4 MB', () => {
    const plan = planImages([
      { id: 'small', byteSize: 900_000 },
      { id: 'big', byteSize: IMAGE_DOWNSAMPLE_BYTES + 1 },
    ])
    expect(plan.images[1]).toEqual({ id: 'big', dpi: PRINT_IMAGE_DPI, downsampled: true })
    expect(plan.images[0].downsampled).toBe(false)
    expect(plan.sourceUnchanged).toBe(true)
    expect(PRINT_IMAGE_DPI).toBe(200)
  })

  it('runs in the browser under 20 MB and in a worker above', () => {
    expect(exportRunner(LOCAL_EXPORT_LIMIT_BYTES - 1)).toBe('browser')
    expect(exportRunner(LOCAL_EXPORT_LIMIT_BYTES)).toBe('worker')
  })

  it('is generated from the tree, so text stays selectable', () => {
    expect(EXPORT_FROM_BITMAP).toBe(false)
    expect(PDF_TEXT_SELECTABLE).toBe(true)
  })

  it('emits document.export.pdf with page count, byte size and layout', () => {
    expect(exportEvent({ pageCount: 3, byteSize: 1200, layout: 'certificate' })).toEqual({
      name: 'document.export.pdf',
      pageCount: 3,
      byteSize: 1200,
      layout: 'certificate',
    })
  })
})

describe('certificate and report layouts', () => {
  it('accepts one PNG or SVG under 1 MB and nothing else', () => {
    expect(validateBranding({ byteSize: 10_000, mimeType: 'image/png' }).ok).toBe(true)
    expect(validateBranding({ byteSize: 10_000, mimeType: 'image/svg+xml' }).ok).toBe(true)
    const gif = validateBranding({ byteSize: 10_000, mimeType: 'image/gif' })
    expect(gif.ok).toBe(false)
    const big = validateBranding({ byteSize: BRANDING_MAX_BYTES + 1, mimeType: 'image/png' })
    expect(big.ok).toBe(false)
    if (!big.ok) expect(big.code).toBe('too-large')
  })

  it('keeps certificate text at 11 pt or larger with the recipient under the title', () => {
    const sizes = certificateTextSizes({ titlePt: 28 })
    expect(sizes.bodyPt).toBe(CERTIFICATE_MIN_PT)
    expect(sizes.titlePt).toBe(28)
    expect(sizes.recipientPt).toBeLessThan(sizes.titlePt)
    expect(sizes.recipientPt).toBeGreaterThanOrEqual(CERTIFICATE_MIN_PT)
    expect(certificateTextSizes({ titlePt: 8 }).titlePt).toBe(CERTIFICATE_MIN_PT)
  })

  it('keeps the verification code as left-to-right text', () => {
    const sizes = certificateTextSizes({ titlePt: 24 })
    expect(sizes.verificationCodeIsText).toBe(true)
    expect(sizes.verificationCodeDirection).toBe('ltr')
  })

  it('never stores a layout as a file on its own', () => {
    expect(layoutSpec('certificate').storedAsFile).toBe(false)
    expect(layoutSpec('report').storedAsFile).toBe(false)
    expect(layoutSpec('certificate').rtlMirrored).toBe(true)
    expect(layoutSpec('report').rtlMirrored).toBe(true)
  })

  it('lists missing certificate and report content before generation', () => {
    expect(
      missingLayoutContent('certificate', { title: 'Certificate', recipientName: '  ' }),
    ).toEqual(['recipientName', 'courseName', 'issuedOn', 'signatureLine', 'verificationCode'])
    expect(
      missingLayoutContent('report', { header: 'Week 3', summaryNumbers: [], chartSlot: 'chart' }),
    ).toEqual(['summaryNumbers', 'table', 'dateRange'])
  })

  it('falls back to neutral for these layouts only when the theme fails print contrast', () => {
    const failing = resolveLayoutPrint({ ...NEUTRAL_PRINT_SET }, [
      { token: 'print.text', fg: '#f2f2f2' },
    ])
    expect(failing.fellBack).toBe(true)
    expect(failing.print['print.text']).toBe(NEUTRAL_PRINT_SET['print.text'])
    expect(failing.note).toContain('neutral print set')

    const passing = resolveLayoutPrint({ ...NEUTRAL_PRINT_SET }, [
      { token: 'print.text', fg: '#1a1a1a' },
    ])
    expect(passing.fellBack).toBe(false)
    expect(passing.note).toBeNull()

    // A dark theme is a warning, not a block, but the sheet still moves onto white
    // paper and that has to be reported as a fallback, not left to the caller.
    const dark = resolveLayoutPrint(
      { ...NEUTRAL_PRINT_SET, 'print.surface': '#12151d', 'print.text': '#f5f5f5' },
      [{ token: 'print.text', fg: '#f5f5f5', bg: '#12151d' }],
    )
    expect(dark.print['print.surface']).toBe(NEUTRAL_PRINT_SET['print.surface'])
    expect(dark.fellBack).toBe(true)
  })
})
