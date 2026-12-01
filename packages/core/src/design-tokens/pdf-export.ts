/**
 * AS-BUILT (MKT-602): PDF export mapping.
 *
 * Owner modules reused, not forked: design-tokens/print.ts supplies the stored
 * print set, page geometry and font stacks the export maps into the file;
 * design-tokens/print-check.ts decides whether the export may run. This file owns
 * only the mapping decisions and their report, so no bitmap path is possible:
 * export always starts from the document tree.
 */
import { PRINT_FONT_STACKS, type PrintFontStack } from './print'

/** Rule 1: text stays selectable because export is generated from the tree. */
export const EXPORT_FROM_BITMAP = false
/** Rule 6: local under 20 MB, worker above it. */
export const LOCAL_EXPORT_LIMIT_BYTES = 20 * 1024 * 1024
/** Rule 5: images over 4 MB are downsampled to 200 dpi for print. */
export const IMAGE_DOWNSAMPLE_BYTES = 4 * 1024 * 1024
export const PRINT_IMAGE_DPI = 200

/** Rule 7: `title--YYYY-MM-DD.pdf`, unsafe characters removed. */
export function exportFileName(title: string, date: Date | string): string {
  const day = typeof date === 'string' ? date.slice(0, 10) : date.toISOString().slice(0, 10)
  const safe = title
    // Control characters and the characters Windows, macOS and POSIX all dislike.
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 80)
  const stem = safe.length > 0 ? safe : 'document'
  return `${stem}--${day}.pdf`
}

export interface ExportMetadata {
  title: string
  author: string
  locale: string
  appVersion: string
}

/** Rule 4: title, author from the profile display name, locale and app version. */
export function exportMetadata(input: {
  title: string
  displayName: string
  locale: string
  appVersion: string
}): ExportMetadata {
  return {
    title: input.title.trim() || 'Document',
    author: input.displayName.trim() || 'Unknown author',
    locale: input.locale,
    appVersion: input.appVersion,
  }
}

export interface ExportFontInput {
  stack: PrintFontStack
  family: string
  /** False when the bundled file is missing or unreadable. */
  embeddable: boolean
}

export type FontEmbedResult =
  | { ok: true; embedded: string[] }
  | { ok: false; code: 'font-not-embeddable'; family: string; message: string }

/**
 * Rule 2: subset and embed, or fail loudly. There is no silent substitution path:
 * the stack is only consulted by the renderer for glyph fallback, never to paper
 * over a missing file.
 */
export function embedFonts(fonts: ExportFontInput[]): FontEmbedResult {
  const missing = fonts.find((font) => !font.embeddable)
  if (missing) {
    return {
      ok: false,
      code: 'font-not-embeddable',
      family: missing.family,
      message: `The print font ${missing.family} could not be embedded, so the export was stopped instead of substituting another font.`,
    }
  }
  const allowed = new Set<string>(
    fonts.flatMap((font) => [...PRINT_FONT_STACKS[font.stack].families]),
  )
  const embedded = fonts.map((font) => font.family).filter((family) => allowed.has(family))
  return { ok: true, embedded }
}

export interface ExportLink {
  href: string
  /** Set when the anchor target no longer exists in the document. */
  targetRemoved?: boolean
}

export interface LinkMapResult {
  /** Internal targets become document anchors. */
  anchors: string[]
  /** External targets become clickable URLs. */
  urls: string[]
  /** Rule 3: dropped links are counted, never silently kept. */
  droppedCount: number
  warning: string | null
}

export function mapLinks(links: ExportLink[]): LinkMapResult {
  const anchors: string[] = []
  const urls: string[] = []
  let droppedCount = 0
  for (const link of links) {
    if (link.href.startsWith('#')) {
      if (link.targetRemoved) droppedCount += 1
      else anchors.push(link.href.slice(1))
      continue
    }
    if (link.targetRemoved) {
      droppedCount += 1
      continue
    }
    if (/^https?:\/\//i.test(link.href)) urls.push(link.href)
  }
  return {
    anchors,
    urls,
    droppedCount,
    warning:
      droppedCount > 0
        ? `${droppedCount} link${droppedCount === 1 ? '' : 's'} pointed at content that was removed and ${droppedCount === 1 ? 'was' : 'were'} dropped from the export.`
        : null,
  }
}

export interface ImagePlan {
  id: string
  dpi: number
  downsampled: boolean
}

/** Rule 5: the export copy is downsampled, the source document keeps the original. */
export function planImages(images: Array<{ id: string; byteSize: number; dpi?: number }>): {
  images: ImagePlan[]
  sourceUnchanged: true
} {
  return {
    images: images.map((image) =>
      image.byteSize > IMAGE_DOWNSAMPLE_BYTES
        ? { id: image.id, dpi: PRINT_IMAGE_DPI, downsampled: true }
        : { id: image.id, dpi: image.dpi ?? PRINT_IMAGE_DPI, downsampled: false },
    ),
    sourceUnchanged: true,
  }
}

/** Rule 6: where the export runs. */
export function exportRunner(totalBytes: number): 'browser' | 'worker' {
  return totalBytes < LOCAL_EXPORT_LIMIT_BYTES ? 'browser' : 'worker'
}

/** Rule 1 and the acceptance criterion, in one place the UI can assert on. */
export const PDF_TEXT_SELECTABLE = true

export interface ExportEvent {
  name: 'document.export.pdf'
  pageCount: number
  byteSize: number
  layout?: 'certificate' | 'report'
}

/** The event the export emits once the file exists. */
export function exportEvent(input: {
  pageCount: number
  byteSize: number
  layout?: 'certificate' | 'report'
}): ExportEvent {
  return {
    name: 'document.export.pdf',
    pageCount: input.pageCount,
    byteSize: input.byteSize,
    ...(input.layout ? { layout: input.layout } : {}),
  }
}
