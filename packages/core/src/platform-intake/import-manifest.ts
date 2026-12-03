/**
 * @file import-manifest.ts
 * @description Import batch bookkeeping: duplicates, hostile files and resume (spec 25, PLAT-549, PLAT-550,
 * PLAT-553, PLAT-893, PLAT-894).
 *
 * Pure, no I/O. A batch is a list of files with a per-file status. Every file succeeds or fails alone, a
 * persisted manifest lets an interrupted batch resume per file, and the final summary lists skipped and failed
 * files with reasons. File names stay in the local manifest and are never sent to telemetry.
 */

export type ImportFileStatus = 'pending' | 'imported' | 'duplicate' | 'skipped' | 'failed'

export type ImportFailure =
  'malformed' | 'oversized' | 'expansion_too_large' | 'unsupported_type' | 'unreadable'

export interface ImportFileEntry {
  /** Stable key inside the batch (index based), not the name. */
  key: string
  /** Display name, kept only in the local manifest. */
  name: string
  sizeBytes: number
  status: ImportFileStatus
  /** Content hash once computed, used for exact duplicate detection. */
  hash?: string
  /** Title once read, used for the near-duplicate suffix. */
  title?: string
  failure?: ImportFailure
  /** The title given to the new item when a near-duplicate suffix applied. */
  storedTitle?: string
}

export interface ImportManifest {
  batchId: string
  startedAt: string
  files: ImportFileEntry[]
  /** True once every file reached a final status. */
  finished: boolean
}

/** Largest single import file (PLAT-894, proposal). */
export const MAX_IMPORT_FILE_BYTES = 100 * 1024 * 1024
/** Declared-size multiple an archive may expand to before it is rejected (PLAT-550 rule 3, proposal 10x). */
export const MAX_EXPANSION_RATIO = 10
/** Total bytes a single archive may expand to, whatever its declared size says (proposal). */
export const MAX_EXPANDED_BYTES = 512 * 1024 * 1024

export function createManifest(
  batchId: string,
  startedAt: string,
  files: { name: string; sizeBytes: number }[],
): ImportManifest {
  return {
    batchId,
    startedAt,
    files: files.map((file, index) => ({
      key: `f${index}`,
      name: file.name,
      sizeBytes: file.sizeBytes,
      status: 'pending',
    })),
    finished: false,
  }
}

/** Reject a file before reading it when it is over the size policy. Returns the failure or null. */
export function checkImportFile(file: { sizeBytes: number }): ImportFailure | null {
  if (!Number.isFinite(file.sizeBytes) || file.sizeBytes < 0) return 'unreadable'
  if (file.sizeBytes > MAX_IMPORT_FILE_BYTES) return 'oversized'
  return null
}

/**
 * Guard against decompression bombs: compare the running expanded size with the declared compressed size.
 * Call it as bytes are produced. Returns the failure to raise, or null while the file is within bounds.
 */
export function checkExpansion(
  compressedBytes: number,
  expandedBytes: number,
): ImportFailure | null {
  if (expandedBytes > MAX_EXPANDED_BYTES) return 'expansion_too_large'
  const base = Math.max(compressedBytes, 1)
  if (expandedBytes > base * MAX_EXPANSION_RATIO && expandedBytes > 1024 * 1024)
    return 'expansion_too_large'
  return null
}

export type DuplicateVerdict =
  { kind: 'new'; storedTitle: string } | { kind: 'exact_duplicate'; existingKey: string }

/**
 * Decide how one file relates to what the vault already holds (PLAT-549). `known` is per vault, not per
 * folder: every hash and title already stored plus the ones earlier in this batch.
 */
export function classifyDuplicate(
  file: { hash: string; title: string },
  known: { hashes: ReadonlyMap<string, string>; titles: ReadonlySet<string> },
): DuplicateVerdict {
  const existing = known.hashes.get(file.hash)
  if (existing !== undefined) return { kind: 'exact_duplicate', existingKey: existing }
  if (!known.titles.has(file.title)) return { kind: 'new', storedTitle: file.title }
  // Near-duplicate: same title, different content imports as a new item with a numeric suffix.
  let n = 2
  while (known.titles.has(`${file.title} (${n})`)) n += 1
  return { kind: 'new', storedTitle: `${file.title} (${n})` }
}

/** Update one file. Returns a new manifest and marks it finished when nothing is pending. */
export function updateFile(
  manifest: ImportManifest,
  key: string,
  patch: Partial<Omit<ImportFileEntry, 'key' | 'name' | 'sizeBytes'>>,
): ImportManifest {
  const files = manifest.files.map((file) => (file.key === key ? { ...file, ...patch } : file))
  return { ...manifest, files, finished: files.every((file) => file.status !== 'pending') }
}

/** Files still to process after a restart. Completed files never run again (PLAT-553 rule 1). */
export function resumeQueue(manifest: ImportManifest): ImportFileEntry[] {
  return manifest.files.filter((file) => file.status === 'pending')
}

/** True when a stored manifest should show the resume prompt on next launch (PLAT-553 rule 2). */
export function needsResumePrompt(manifest: ImportManifest | null): boolean {
  return manifest !== null && !manifest.finished && resumeQueue(manifest).length > 0
}

export interface ImportSummary {
  total: number
  imported: number
  duplicates: number
  skipped: number
  failed: number
  /** Skipped and failed files with reasons (PLAT-553 rule 4). */
  problems: {
    name: string
    status: 'skipped' | 'failed' | 'duplicate'
    reason: ImportFailure | 'duplicate' | 'skipped'
  }[]
}

export function summarizeImport(manifest: ImportManifest): ImportSummary {
  const summary: ImportSummary = {
    total: manifest.files.length,
    imported: 0,
    duplicates: 0,
    skipped: 0,
    failed: 0,
    problems: [],
  }
  for (const file of manifest.files) {
    if (file.status === 'imported') summary.imported += 1
    else if (file.status === 'duplicate') {
      summary.duplicates += 1
      summary.problems.push({ name: file.name, status: 'duplicate', reason: 'duplicate' })
    } else if (file.status === 'skipped') {
      summary.skipped += 1
      summary.problems.push({ name: file.name, status: 'skipped', reason: 'skipped' })
    } else if (file.status === 'failed') {
      summary.failed += 1
      summary.problems.push({
        name: file.name,
        status: 'failed',
        reason: file.failure ?? 'unreadable',
      })
    }
  }
  return summary
}

/** Parse a stored manifest defensively. Anything that does not fit returns null, never throws. */
export function parseManifest(text: string): ImportManifest | null {
  try {
    const value = JSON.parse(text) as ImportManifest
    if (!value || typeof value.batchId !== 'string' || !Array.isArray(value.files)) return null
    const statuses = new Set<ImportFileStatus>([
      'pending',
      'imported',
      'duplicate',
      'skipped',
      'failed',
    ])
    for (const file of value.files) {
      if (
        typeof file?.key !== 'string' ||
        typeof file.name !== 'string' ||
        !statuses.has(file.status)
      )
        return null
    }
    return value
  } catch {
    return null
  }
}
