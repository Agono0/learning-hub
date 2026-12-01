/**
 * Export a document with its annotations (spec 18/24 CIT-007).
 *
 * Two outputs: a flattened PDF, where highlights and ink are burned into a copy so it reads the same anywhere, and a
 * notes-only EPUB that carries the annotations and not a rewritten book. The original file is never the output: the
 * export names a new file and the plan refuses any path that resolves to the source, because an export that
 * overwrites the document it annotates destroys the thing the annotations point at. Hidden layers follow the
 * reader's LYR-005 choice. A large document exports in the background rather than holding the screen.
 */

export type ExportKind = 'flattened-pdf' | 'notes-epub'

export interface ExportDoc {
  id: string
  title: string
  /** Path of the original; it is read, never written. */
  sourcePath: string
  /** Size in bytes, used to decide whether the export runs in the background. */
  sizeBytes: number
}

export interface ExportAnnotation {
  page: number
  text: string
  /** True when the annotation sits on a layer the reader hid. */
  hiddenLayer?: boolean
}

export interface ExportOptions {
  kind: ExportKind
  /** The LYR-005 choice: burn hidden layers in, or leave them out. */
  includeHiddenLayers?: boolean
  /** Size above which the export runs in the background. */
  backgroundAboveBytes?: number
}

export interface ExportPlan {
  kind: ExportKind
  filename: string
  outputPath: string
  background: boolean
  /** Annotations the plan will write, in page order. */
  annotations: ExportAnnotation[]
  /** True when hidden-layer annotations were dropped by the reader's choice. */
  hiddenDropped: boolean
}

export const BACKGROUND_EXPORT_BYTES = 25 * 1024 * 1024

function slug(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80)
}

/** The export name carries the document title, so a folder of exports is readable. */
export function exportFilename(doc: ExportDoc, kind: ExportKind): string {
  const base = slug(doc.title) === '' ? doc.id : slug(doc.title)
  return kind === 'flattened-pdf' ? `${base}-annotated.pdf` : `${base}-notes.epub`
}

export function planExport(
  doc: ExportDoc,
  annotations: readonly ExportAnnotation[],
  opts: ExportOptions,
): ExportPlan {
  const includeHidden = opts.includeHiddenLayers === true
  const kept = annotations
    .filter((a) => includeHidden || a.hiddenLayer !== true)
    .sort((a, b) => a.page - b.page)
  const filename = exportFilename(doc, opts.kind)
  const dir = doc.sourcePath.replace(/[^/]+$/, '')
  const outputPath = `${dir}${filename}`
  if (outputPath === doc.sourcePath) {
    throw new Error('export would overwrite the original document')
  }
  return {
    kind: opts.kind,
    filename,
    outputPath,
    background: doc.sizeBytes > (opts.backgroundAboveBytes ?? BACKGROUND_EXPORT_BYTES),
    annotations: kept,
    hiddenDropped: kept.length !== annotations.length,
  }
}

/** The notes-only EPUB groups by page; it never rewrites the book's own text. */
export function notesMarkdown(doc: ExportDoc, annotations: readonly ExportAnnotation[]): string {
  const byPage = new Map<number, ExportAnnotation[]>()
  for (const a of [...annotations].sort((x, y) => x.page - y.page)) {
    byPage.set(a.page, [...(byPage.get(a.page) ?? []), a])
  }
  const lines = [`# ${doc.title}`, '']
  if (byPage.size === 0) lines.push('_No annotations._')
  for (const [page, items] of byPage) {
    lines.push(`## Page ${page}`, '')
    for (const item of items) lines.push(`- ${item.text}`)
    lines.push('')
  }
  return `${lines.join('\n').trimEnd()}\n`
}
