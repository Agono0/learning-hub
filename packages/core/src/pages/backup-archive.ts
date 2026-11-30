/**
 * A workspace backup file (spec 04 PGS-340, PGS-343): a zip holding a manifest, one Markdown file
 * per page, a structure and links file, and any attachments the caller passes. The manifest lists
 * every entry with its byte count and checksum, so verifying a backup never needs the app that made
 * it: read the manifest, hash the files, compare.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import {
  buildBackupManifest,
  verifyBackup,
  type BackupManifest,
  type VerifyReport,
} from './backup-plan'

export const BACKUP_MANIFEST_PATH = 'manifest.json'
export const BACKUP_STRUCTURE_PATH = 'structure.json'

export interface BackupPageInput {
  /** Path inside the archive, such as `pages/annual-report.md`. */
  path: string
  markdown: string
}

export interface BuildArchiveInput {
  appVersion: string
  schemaVersion: number
  now: number
  scope: { kind: 'workspace' | 'space'; id: string }
  pages: readonly BackupPageInput[]
  /** Structure and links: page tree, ids, resolved links. */
  structure: unknown
  /** Attachments and other files, keyed by their path in the archive. */
  files?: ReadonlyMap<string, Uint8Array>
}

export interface BuiltArchive {
  bytes: Uint8Array
  manifest: BackupManifest
}

/** A page title as a file name: readable, lower case, no separators that mean something in a path. */
export function pagePath(title: string, pageId: string, taken: Set<string>): string {
  const base =
    title
      .trim()
      .toLowerCase()
      .replace(/[\\/:*?"<>|#%]+/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || pageId.slice(0, 12)
  let path = `pages/${base}.md`
  let n = 2
  while (taken.has(path)) path = `pages/${base}-${n++}.md`
  taken.add(path)
  return path
}

export function buildWorkspaceArchive(input: BuildArchiveInput): BuiltArchive {
  const entries = new Map<string, Uint8Array>()
  for (const page of input.pages) entries.set(page.path, strToU8(page.markdown))
  entries.set(BACKUP_STRUCTURE_PATH, strToU8(JSON.stringify(input.structure, null, 2)))
  for (const [path, bytes] of input.files ?? new Map<string, Uint8Array>()) entries.set(path, bytes)
  const manifest = buildBackupManifest({
    appVersion: input.appVersion,
    schemaVersion: input.schemaVersion,
    createdAt: input.now,
    scope: input.scope,
    pages: input.pages.length,
    entries,
  })
  const withManifest = new Map(entries)
  withManifest.set(BACKUP_MANIFEST_PATH, strToU8(JSON.stringify(manifest, null, 2)))
  return { bytes: zipSync(Object.fromEntries(withManifest)), manifest }
}

export interface ReadArchive {
  manifest: BackupManifest | null
  files: Map<string, Uint8Array>
  structure: unknown | null
}

/** Read an archive back. A manifest that does not parse counts as no manifest, never as empty. */
export function readWorkspaceArchive(bytes: Uint8Array): ReadArchive {
  let entries: Record<string, Uint8Array>
  try {
    entries = unzipSync(bytes)
  } catch {
    // A file that is not a zip at all is not a backup, and says so instead of throwing at the caller.
    return { manifest: null, files: new Map(), structure: null }
  }
  const files = new Map<string, Uint8Array>()
  for (const [path, data] of Object.entries(entries))
    if (path !== BACKUP_MANIFEST_PATH) files.set(path, data)
  let manifest: BackupManifest | null = null
  const raw = entries[BACKUP_MANIFEST_PATH]
  if (raw) {
    try {
      const parsed = JSON.parse(strFromU8(raw)) as BackupManifest
      if (parsed && Array.isArray(parsed.files)) manifest = parsed
    } catch {
      manifest = null
    }
  }
  let structure: unknown | null = null
  const structureRaw = entries[BACKUP_STRUCTURE_PATH]
  if (structureRaw) {
    try {
      structure = JSON.parse(strFromU8(structureRaw))
    } catch {
      structure = null
    }
  }
  return { manifest, files, structure }
}

/** Check every file against the manifest: a backup nobody verified is a hope, not a backup. */
export function verifyWorkspaceArchive(bytes: Uint8Array): VerifyReport {
  const { manifest, files } = readWorkspaceArchive(bytes)
  return verifyBackup(manifest, files)
}
