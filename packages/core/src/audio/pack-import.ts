/**
 * Sound pack import pipeline (AMB-1904): zip archives and manifest+picked
 * files, with a structured validation report for the import UI.
 *
 * A pack archive is a zip under 8 MB (AMB-1904 rule 1) containing
 * `manifest.json` at its root plus every audio file the manifest lists.
 * Import works fully offline: zip inflate uses the platform
 * `DecompressionStream` (browsers, Node >= 18) and hashing uses WebCrypto,
 * so no network or server round trip is involved (rule 7).
 *
 * What this module checks, in order:
 *   1. Archive size cap (rule 1).
 *   2. Zip integrity: no multi-disk archives, no encrypted entries, no
 *      zip64, no duplicate or unsafe entry names (traversal, absolute
 *      paths, backslashes) - unsafe archives are refused outright.
 *      The archive cap does not bound memory on its own (deflate expands
 *      about 1000:1), so an entry that declares or inflates past
 *      PACK_MAX_UNCOMPRESSED_BYTES is refused before it is buffered, and
 *      an entry whose data runs past the end of the archive is refused
 *      rather than silently truncated.
 *   3. The manifest parses and passes validatePackManifest (licence
 *      required per file, allowlisted licences, credit lines, hashes).
 *   4. Every manifest file is present in the archive and matches its
 *      declared SHA-256 (AMB-102 rule 2); a missing or mismatched file
 *      refuses the whole pack, never a partial install (rule 6 defers
 *      the audio decode check to the caller, which only the web audio
 *      layer can perform).
 *   5. Version replacement: importing an already-installed id requires a
 *      HIGHER manifest version; the same or a lower version is refused
 *      with a reason (decision: a silent reinstall of identical bytes is
 *      indistinguishable from a mistake, so the report says why).
 *
 * Extra archive entries the manifest does not list are ignored with a
 * warning rather than refused: they cannot be reached by the mixer, and
 * refusing would punish packs that bundle a README (documented decision).
 *
 * The `imported` record built here is marked `imported: true` (rule 3)
 * and stays device-local; nothing in this module uploads (rule 5).
 */

import {
  PACK_MAX_BYTES,
  PACK_MAX_UNCOMPRESSED_BYTES,
  installRecordFor,
  validatePackManifest,
  verifyPackFile,
  type InstalledPackRecord,
  type PackManifest,
} from './packs'

/** Name of the manifest inside a pack archive (documented convention). */
export const PACK_MANIFEST_NAME = 'manifest.json'

/** One extracted zip entry. */
export interface ZipEntry {
  name: string
  data: Uint8Array
}

/** Structured import outcome for the validation report UI (AMB-1904 UI). */
export type PackImportReport =
  | {
      ok: true
      manifest: PackManifest
      /** Install record to persist (marked imported, carries author). */
      record: InstalledPackRecord
      /** File bytes keyed by manifest path, ready for local storage. */
      files: Map<string, Uint8Array>
      /** Non-fatal notes (e.g. unlisted archive entries ignored). */
      warnings: string[]
      /** Set when this import replaces an older installed version. */
      replacedVersion?: number
    }
  | { ok: false; errors: string[]; warnings: string[] }

// ─── Zip reading ────────────────────────────────────────────────────────────

const EOCD_SIG = 0x06054b50
const CENTRAL_SIG = 0x02014b50
const LOCAL_SIG = 0x04034b50
/** EOCD is 22 bytes plus a comment of up to 64 KiB. */
const EOCD_SEARCH_WINDOW = 22 + 0xffff

class ZipFormatError extends Error {}

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const start = Math.max(0, bytes.length - EOCD_SEARCH_WINDOW)
  for (let i = bytes.length - 22; i >= start; i--) {
    if (view.getUint32(i, true) === EOCD_SIG) return i
  }
  throw new ZipFormatError('not a zip archive (no end of central directory)')
}

/**
 * Inflates raw-deflate data; stored entries pass through after a length check.
 *
 * The decompression is read in chunks and aborted the moment it passes
 * `expectedSize` or the budget, so a bomb costs the budget rather than the
 * expansion: an 8 MB archive of zeros would otherwise inflate to gigabytes
 * inside the tab before any size check could run. `expectedSize` comes from the
 * central directory, which an attacker writes, so the budget is the real bound.
 */
async function inflate(
  method: number,
  data: Uint8Array,
  expectedSize: number,
  budget: number,
): Promise<Uint8Array> {
  if (method === 0) {
    if (data.length !== expectedSize) {
      throw new ZipFormatError(
        `stored entry carries ${data.length} bytes, the directory declares ${expectedSize}`,
      )
    }
    return data
  }
  if (method !== 8) throw new ZipFormatError(`unsupported compression method ${method}`)
  if (typeof DecompressionStream === 'undefined') {
    throw new ZipFormatError('this platform cannot inflate zip entries')
  }
  const limit = Math.min(expectedSize, budget)
  const stream = new Blob([data.slice().buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.length
      if (total > limit) {
        throw new ZipFormatError(
          `entry inflates past its declared size (${expectedSize} bytes) or the ${budget} byte budget; refused rather than buffered`,
        )
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  if (total !== expectedSize) {
    throw new ZipFormatError('inflated size does not match the central directory')
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const chunk of chunks) {
    out.set(chunk, at)
    at += chunk.length
  }
  return out
}

function isUnsafeEntryName(name: string): boolean {
  return (
    name.length === 0 ||
    name.startsWith('/') ||
    name.includes('\\') ||
    name.split('/').some((part) => part === '..' || part === '')
  )
}

/** Bounds applied while reading an archive. */
export interface ZipReadOptions {
  /**
   * Cap on the total bytes this archive may inflate to. Defaults to
   * {@link PACK_MAX_UNCOMPRESSED_BYTES}; tests pass a small value so a bomb
   * fixture stays cheap.
   */
  maxUncompressedBytes?: number
}

/**
 * Extracts every file entry from a zip archive. Directory entries (names
 * ending in "/") are skipped. Throws ZipFormatError on structural problems,
 * on an entry whose data runs past the end of the archive, and on an archive
 * that would inflate past the uncompressed budget; callers translate that
 * into a refusal reason.
 */
export async function parseZipEntries(
  bytes: Uint8Array,
  options: ZipReadOptions = {},
): Promise<ZipEntry[]> {
  const budget = options.maxUncompressedBytes ?? PACK_MAX_UNCOMPRESSED_BYTES
  if (!Number.isSafeInteger(budget) || budget <= 0) {
    throw new ZipFormatError(`maxUncompressedBytes must be a positive integer, got ${budget}`)
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const eocd = findEndOfCentralDirectory(bytes)
  if (view.getUint16(eocd + 4, true) !== 0 || view.getUint16(eocd + 6, true) !== 0) {
    throw new ZipFormatError('multi-disk archives are not supported')
  }
  const count = view.getUint16(eocd + 10, true)
  let at = view.getUint32(eocd + 16, true)
  const entries: ZipEntry[] = []
  const seen = new Set<string>()
  let totalUncompressed = 0
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== CENTRAL_SIG) {
      throw new ZipFormatError('corrupt central directory')
    }
    const flags = view.getUint16(at + 8, true)
    const method = view.getUint16(at + 10, true)
    const compressedSize = view.getUint32(at + 20, true)
    const size = view.getUint32(at + 24, true)
    const nameLen = view.getUint16(at + 28, true)
    const extraLen = view.getUint16(at + 30, true)
    const commentLen = view.getUint16(at + 32, true)
    const localOffset = view.getUint32(at + 42, true)
    if (flags & 0x1) throw new ZipFormatError('encrypted entries are not supported')
    if (compressedSize === 0xffffffff || size === 0xffffffff || localOffset === 0xffffffff) {
      throw new ZipFormatError('zip64 archives are not supported')
    }
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen))
    at += 46 + nameLen + extraLen + commentLen
    if (name.endsWith('/')) continue
    if (isUnsafeEntryName(name)) {
      throw new ZipFormatError(`unsafe entry name: ${name}`)
    }
    if (seen.has(name)) throw new ZipFormatError(`duplicate entry: ${name}`)
    seen.add(name)
    if (size > budget) {
      throw new ZipFormatError(
        `entry ${name} declares ${size} bytes, past the ${budget} byte budget; refused before inflating`,
      )
    }
    totalUncompressed += size
    if (totalUncompressed > budget) {
      throw new ZipFormatError(
        `archive declares ${totalUncompressed} bytes across its entries, past the ${budget} byte budget`,
      )
    }
    if (view.getUint32(localOffset, true) !== LOCAL_SIG) {
      throw new ZipFormatError('corrupt local header')
    }
    const localNameLen = view.getUint16(localOffset + 26, true)
    const localExtraLen = view.getUint16(localOffset + 28, true)
    const dataStart = localOffset + 30 + localNameLen + localExtraLen
    if (dataStart + compressedSize > bytes.length) {
      throw new ZipFormatError(
        `entry ${name} data runs past the end of the archive (${dataStart + compressedSize} > ${bytes.length})`,
      )
    }
    const data = bytes.subarray(dataStart, dataStart + compressedSize)
    entries.push({ name, data: await inflate(method, data, size, budget) })
  }
  return entries
}

// ─── Import orchestration ───────────────────────────────────────────────────

/** Shared post-manifest checks for both import forms. */
async function buildReport(
  manifestData: unknown,
  bytesFor: (path: string) => Uint8Array | undefined,
  extraWarnings: string[],
  installed: readonly InstalledPackRecord[],
  now: string,
): Promise<PackImportReport> {
  const parsed = validatePackManifest(manifestData)
  if (!parsed.ok) return { ok: false, errors: parsed.errors, warnings: extraWarnings }
  const { manifest } = parsed
  const warnings = [...extraWarnings]

  const existing = installed.find((p) => p.id === manifest.id)
  if (existing && manifest.version <= existing.version) {
    return {
      ok: false,
      errors: [
        `pack "${manifest.id}" is already installed at version ${existing.version}; ` +
          `import requires a higher version (got ${manifest.version})`,
      ],
      warnings,
    }
  }

  const files = new Map<string, Uint8Array>()
  for (const entry of manifest.files) {
    const data = bytesFor(entry.path)
    if (!data) {
      return { ok: false, errors: [`file missing from the pack: ${entry.path}`], warnings }
    }
    if (data.length !== entry.bytes) {
      return {
        ok: false,
        errors: [
          `file ${entry.path} is ${data.length} bytes, the manifest declares ${entry.bytes}`,
        ],
        warnings,
      }
    }
    if (!(await verifyPackFile(data, entry.sha256))) {
      return {
        ok: false,
        errors: [`file ${entry.path} does not match its manifest SHA-256; the pack is refused`],
        warnings,
      }
    }
    files.set(entry.path, data)
  }

  return {
    ok: true,
    manifest,
    record: installRecordFor(manifest, now, true),
    files,
    warnings,
    replacedVersion: existing?.version,
  }
}

/**
 * Imports a pack from a zip archive (AMB-1904 rule 1, first form). The
 * archive itself must be under the 8 MB cap; audio decode is the caller's
 * job (rule 6: refuse the whole pack when any layer fails to decode).
 */
export async function importPackFromArchive(
  archive: Uint8Array,
  installed: readonly InstalledPackRecord[],
  now: string,
): Promise<PackImportReport> {
  if (archive.byteLength > PACK_MAX_BYTES) {
    return {
      ok: false,
      errors: [
        `pack archive is ${archive.byteLength} bytes; the limit is ${PACK_MAX_BYTES} (8 MB)`,
      ],
      warnings: [],
    }
  }
  let entries: ZipEntry[]
  try {
    entries = await parseZipEntries(archive)
  } catch (err) {
    return {
      ok: false,
      errors: [`could not read the pack archive: ${(err as Error).message}`],
      warnings: [],
    }
  }
  const byName = new Map(entries.map((e) => [e.name, e.data]))
  const manifestBytes = byName.get(PACK_MANIFEST_NAME)
  if (!manifestBytes) {
    return {
      ok: false,
      errors: [`the archive has no ${PACK_MANIFEST_NAME} at its root`],
      warnings: [],
    }
  }
  let manifestData: unknown
  try {
    manifestData = JSON.parse(new TextDecoder().decode(manifestBytes))
  } catch {
    return { ok: false, errors: [`${PACK_MANIFEST_NAME} is not valid JSON`], warnings: [] }
  }
  // Entries the manifest does not list are unreachable; warn, don't refuse.
  const listed = new Set([PACK_MANIFEST_NAME])
  const extraWarnings: string[] = []
  return buildReport(
    manifestData,
    (path) => {
      listed.add(path)
      return byName.get(path)
    },
    extraWarnings,
    installed,
    now,
  ).then((report) => {
    for (const name of byName.keys()) {
      if (!listed.has(name))
        report.warnings.push(`archive entry ignored (not in manifest): ${name}`)
    }
    return report
  })
}

/**
 * Imports a pack from a manifest plus files the user picked individually
 * (AMB-1904 rule 1, second form). `files` maps manifest paths to bytes.
 */
export async function importPackFromFiles(
  manifestData: unknown,
  files: ReadonlyMap<string, Uint8Array>,
  installed: readonly InstalledPackRecord[],
  now: string,
): Promise<PackImportReport> {
  return buildReport(manifestData, (path) => files.get(path), [], installed, now)
}
