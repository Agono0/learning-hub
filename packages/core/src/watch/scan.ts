/**
 * WFD-002: what gets read and what is skipped. Unsupported files make no item and are counted, a file
 * still being written waits for ten stable seconds, hidden and temporary files are always skipped,
 * and the summary carries counts by reason (spec 17.12).
 */
export const SCAN_CADENCE_MS = 5 * 60 * 1000
export const STABLE_WINDOW_MS = 10 * 1000
export const SUMMARY_NAME_LIMIT = 10

export const ACCEPTED_EXTENSIONS = [
  'md',
  'markdown',
  'txt',
  'html',
  'htm',
  'pdf',
  'epub',
  'docx',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'mp3',
  'm4a',
  'wav',
] as const

export type SkipReason =
  | 'unsupported_type'
  | 'hidden'
  | 'temporary'
  | 'partial_download'
  | 'still_writing'
  | 'too_large'
  | 'damaged'

export interface ScanFile {
  path: string
  size: number
  modifiedAt: number
  previousSize: number | null
  previousModifiedAt: number | null
}

export interface Skip {
  path: string
  reason: SkipReason
}

/** Rules 1, 3 and 4: the skip rules in order, with the stability window last. */
export function classify(
  file: ScanFile,
  options: { now: number; maxBytes: number; damaged?: boolean },
): { import: boolean; reason: SkipReason | null } {
  const name = file.path.split('/').pop() ?? file.path
  const extension = name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
  if (name.startsWith('.')) return { import: false, reason: 'hidden' }
  if (/\.(tmp|temp|swp|bak)$/i.test(name)) return { import: false, reason: 'temporary' }
  if (/\.(crdownload|part|partial|download)$/i.test(name)) {
    return { import: false, reason: 'partial_download' }
  }
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(extension)) {
    return { import: false, reason: 'unsupported_type' }
  }
  if (file.size > options.maxBytes) return { import: false, reason: 'too_large' }
  if (options.damaged === true) return { import: false, reason: 'damaged' }
  const stable =
    file.previousSize === file.size &&
    file.previousModifiedAt === file.modifiedAt &&
    options.now - file.modifiedAt >= STABLE_WINDOW_MS
  return stable ? { import: true, reason: null } : { import: false, reason: 'still_writing' }
}

export interface ScanSummary {
  scanned: number
  imported: number
  skipped: Skip[]
  countsByReason: Partial<Record<SkipReason, number>>
  recentNames: string[]
  nextScanAt: number
}

/** Rule 2 and 7: counts by reason, the ten most recent names, and the next scan time. */
export function scanSummary(
  files: readonly ScanFile[],
  options: { now: number; maxBytes: number },
): ScanSummary {
  const skipped: Skip[] = []
  let imported = 0
  for (const file of files) {
    const verdict = classify(file, options)
    if (verdict.import) imported += 1
    else if (verdict.reason !== null) skipped.push({ path: file.path, reason: verdict.reason })
  }
  const countsByReason: Partial<Record<SkipReason, number>> = {}
  for (const skip of skipped) countsByReason[skip.reason] = (countsByReason[skip.reason] ?? 0) + 1
  return {
    scanned: files.length,
    imported,
    skipped,
    countsByReason,
    recentNames: skipped
      .slice(-SUMMARY_NAME_LIMIT)
      .map((skip) => skip.path.split('/').pop() ?? skip.path),
    nextScanAt: options.now + SCAN_CADENCE_MS,
  }
}
