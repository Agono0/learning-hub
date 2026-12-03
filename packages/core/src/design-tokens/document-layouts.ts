/**
 * AS-BUILT (MKT-603): certificate and report layout tokens.
 *
 * Owner modules reused, not forked: design-tokens/print.ts owns the print set and
 * document surface tokens, design-tokens/print-check.ts owns the contrast verdict
 * these layouts defer to, design-tokens/pdf-export.ts owns the export event. These
 * layouts accept theme tokens and one branding image, and no new layout code path
 * outside them.
 */
import { NEUTRAL_PRINT_SET, type PrintSet } from './print'
import { checkPrintExport } from './print-check'

export type DocumentLayout = 'certificate' | 'report'
export const DOCUMENT_LAYOUTS: readonly DocumentLayout[] = ['certificate', 'report']

/** Rule 5: certificate text never renders below 11 pt. */
export const CERTIFICATE_MIN_PT = 11
/** Rule 3: branding slot limits. */
export const BRANDING_MAX_BYTES = 1024 * 1024
export const BRANDING_MIME_TYPES = ['image/png', 'image/svg+xml'] as const

export interface BrandingImage {
  byteSize: number
  mimeType: string
}

export type BrandingCheck =
  | { ok: true; image: BrandingImage }
  | { ok: false; code: 'too-large' | 'bad-type'; message: string }

/** Rule 3: exactly one image, PNG or SVG, at most 1 MB. */
export function validateBranding(image: BrandingImage | undefined): BrandingCheck {
  if (!image) return { ok: false, code: 'bad-type', message: 'A branding image is required.' }
  if (!(BRANDING_MIME_TYPES as readonly string[]).includes(image.mimeType)) {
    return {
      ok: false,
      code: 'bad-type',
      message: `The branding slot takes PNG or SVG, not ${image.mimeType}.`,
    }
  }
  if (image.byteSize > BRANDING_MAX_BYTES) {
    return {
      ok: false,
      code: 'too-large',
      message: `The branding image is ${Math.round(image.byteSize / 1024)} KB, over the 1 MB limit.`,
    }
  }
  return { ok: true, image }
}

export interface CertificateContent {
  title: string
  recipientName: string
  courseName: string
  issuedOn: string
  signatureLine: string
  verificationCode: string
}

export interface ReportContent {
  header: string
  summaryNumbers: Array<{ label: string; value: string }>
  chartSlot: string
  table: { columns: string[]; rows: string[][] }
  dateRange: string
}

export interface LayoutTextSizes {
  titlePt: number
  recipientPt: number
  bodyPt: number
  /** Rule 4: the code is text, so it stays searchable. */
  verificationCodeIsText: true
  verificationCodeDirection: 'ltr'
}

/** Rule 5: the recipient name is the largest element after the title. */
export function certificateTextSizes(input: {
  titlePt: number
  recipientPt?: number
}): LayoutTextSizes {
  const titlePt = Math.max(CERTIFICATE_MIN_PT, input.titlePt)
  const recipientPt = Math.max(
    CERTIFICATE_MIN_PT,
    Math.min(titlePt, input.recipientPt ?? titlePt - 2),
  )
  return {
    titlePt,
    recipientPt,
    bodyPt: CERTIFICATE_MIN_PT,
    verificationCodeIsText: true,
    verificationCodeDirection: 'ltr',
  }
}

export interface LayoutSpec {
  layout: DocumentLayout
  fields: string[]
  slots: string[]
  /** Rule 7: generated on demand, stored only when the user downloads. */
  storedAsFile: false
  /** Arabic and RTL: both layouts have a mirrored variant. */
  rtlMirrored: boolean
  branding: BrandingImage | null
}

export function layoutSpec(layout: DocumentLayout, branding?: BrandingImage): LayoutSpec {
  const check = validateBranding(branding)
  return {
    layout,
    fields:
      layout === 'certificate'
        ? ['title', 'recipientName', 'courseName', 'issuedOn', 'signatureLine', 'verificationCode']
        : ['header', 'summaryNumbers', 'chartSlot', 'table', 'dateRange'],
    slots:
      layout === 'certificate'
        ? ['signature', 'verificationCode', 'branding']
        : ['chart', 'branding'],
    storedAsFile: false,
    rtlMirrored: true,
    branding: check.ok ? check.image : null,
  }
}

export interface LayoutPrintResolution {
  print: PrintSet
  fellBack: boolean
  note: string | null
}

/**
 * Rule 6: a theme that fails print contrast falls back to neutral for these two
 * layouts only. The theme itself is untouched, so a themed page keeps its tokens.
 */
export function resolveLayoutPrint(
  print: PrintSet,
  pairs: Parameters<typeof checkPrintExport>[0]['pairs'],
): LayoutPrintResolution {
  const verdict = checkPrintExport({ print, pairs })
  if (verdict.status === 'blocked') {
    return {
      print: { ...NEUTRAL_PRINT_SET },
      fellBack: true,
      note: 'This theme fails print contrast, so the certificate and report use the neutral print set.',
    }
  }
  // A dark surface is only a warning, but the sheet still moves onto white paper, so the
  // fallback is reported here too rather than leaving the caller to compare surfaces.
  return {
    print: verdict.effectivePrint,
    fellBack: verdict.effectivePrint['print.surface'] !== print['print.surface'],
    note: null,
  }
}

/** Rule 1 and 2: the fixed field lists, so a theme can style but not restructure. */
export const CERTIFICATE_FIELDS = [
  'title',
  'recipientName',
  'courseName',
  'issuedOn',
  'signatureLine',
  'verificationCode',
] as const
export const REPORT_FIELDS = [
  'header',
  'summaryNumbers',
  'chartSlot',
  'table',
  'dateRange',
] as const

/** A string field counts as content only when it carries text. */
function blankText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length === 0
}

/** A summary strip prints a label and a value, so it is content only when one entry carries either. */
function summaryStripBlank(entries: unknown[]): boolean {
  return entries.every((entry) => {
    if (entry === null || typeof entry !== 'object') return true
    const { label, value } = entry as { label?: unknown; value?: unknown }
    return (label === undefined || blankText(label)) && (value === undefined || blankText(value))
  })
}

/** A table prints its cells, so it is content only when one cell carries text. */
function tableBlank(table: { columns?: string[]; rows?: string[][] }): boolean {
  if (!table.columns?.length || !table.rows?.length) return true
  return table.rows.every(
    (row) => !Array.isArray(row) || row.every((cell) => cell === undefined || blankText(cell)),
  )
}

/** Rules 1 and 2: required content per layout, checked before generation. */
export function missingLayoutContent(
  layout: 'certificate',
  content: Partial<CertificateContent>,
): string[]
export function missingLayoutContent(layout: 'report', content: Partial<ReportContent>): string[]
export function missingLayoutContent(
  layout: DocumentLayout,
  content: Partial<CertificateContent & ReportContent>,
): string[]
export function missingLayoutContent(
  layout: DocumentLayout,
  content: Partial<CertificateContent & ReportContent>,
): string[] {
  const fields = layout === 'certificate' ? CERTIFICATE_FIELDS : REPORT_FIELDS
  return fields.filter((field) => {
    const value = (content as Record<string, unknown>)[field]
    if (value === undefined || value === null) return true
    if (Array.isArray(value)) {
      if (value.length === 0) return true
      const entries = value as unknown[]
      const allObjects = entries.every((entry) => entry !== null && typeof entry === 'object')
      return allObjects ? summaryStripBlank(entries) : false
    }
    if (typeof value === 'object') {
      return tableBlank(value as { columns?: string[]; rows?: string[][] })
    }
    return blankText(value)
  })
}
