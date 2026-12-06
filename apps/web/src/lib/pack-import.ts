/**
 * Web orchestration for sound pack imports (AMB-1904): core validation,
 * the decode-all-or-refuse check (rule 6), local persistence and the
 * `soundpack.imported` client event.
 *
 * The flow is adapter-based so it is unit-testable without jsdom (same
 * pattern as audio-session): the page supplies WebAudio decoding and
 * IndexedDB storage, tests supply fakes. Nothing here uploads; imported
 * packs are device-local (rule 5) and the whole flow works offline
 * (rule 7).
 */

import { type InstalledPackRecord } from '@learning-hub/core/audio/packs'
import { type PackImportReport } from '@learning-hub/core/audio/pack-import'
import { importPackFromArchive, importPackFromFiles } from '@learning-hub/core/audio'

export type PackImportEvent = 'soundpack.imported'

export interface PackImportAdapters {
  /** Decodes one audio file; MUST throw when the bytes are not playable. */
  decodeAudio(bytes: Uint8Array): Promise<void>
  /** Persists one pack file's bytes locally (IndexedDB in the app). */
  saveFile(packId: string, path: string, bytes: Uint8Array): Promise<void>
  /** Drops all stored files for a pack (used when a version is replaced). */
  deleteFiles(packId: string): Promise<void>
  readInstalled(): InstalledPackRecord[]
  writeInstalled(records: InstalledPackRecord[]): void
  now(): string
  emit?(event: PackImportEvent, packId: string): void
}

/**
 * Runs the decode gate and persists a validated pack. Core validation
 * happens before this is called; a pack that fails to decode one layer is
 * refused entirely, before anything is stored (AMB-1904 rule 6).
 */
async function finishImport(
  report: PackImportReport,
  adapters: PackImportAdapters,
): Promise<PackImportReport> {
  if (!report.ok) return report
  for (const entry of report.manifest.files) {
    const bytes = report.files.get(entry.path)
    if (!bytes) return { ok: false, errors: [`file missing: ${entry.path}`], warnings: [] }
    try {
      await adapters.decodeAudio(bytes)
    } catch {
      return {
        ok: false,
        errors: [`file ${entry.path} could not be decoded as audio; the whole pack is refused`],
        warnings: report.warnings,
      }
    }
  }
  // Decode passed for every layer: safe to replace any older version.
  if (report.replacedVersion !== undefined) {
    await adapters.deleteFiles(report.manifest.id)
  }
  for (const [path, bytes] of report.files) {
    await adapters.saveFile(report.manifest.id, path, bytes)
  }
  const rest = adapters.readInstalled().filter((p) => p.id !== report.manifest.id)
  adapters.writeInstalled([...rest, report.record])
  adapters.emit?.('soundpack.imported', report.manifest.id)
  return report
}

/** Imports a pack from a zip archive (AMB-1904 rule 1, first form). */
export async function importPackZip(
  archive: Uint8Array,
  adapters: PackImportAdapters,
): Promise<PackImportReport> {
  const report = await importPackFromArchive(archive, adapters.readInstalled(), adapters.now())
  return finishImport(report, adapters)
}

/**
 * Imports a pack from a parsed manifest plus individually picked files
 * (AMB-1904 rule 1, second form).
 */
export async function importPackUnpacked(
  manifestData: unknown,
  files: ReadonlyMap<string, Uint8Array>,
  adapters: PackImportAdapters,
): Promise<PackImportReport> {
  const report = await importPackFromFiles(
    manifestData,
    files,
    adapters.readInstalled(),
    adapters.now(),
  )
  return finishImport(report, adapters)
}
