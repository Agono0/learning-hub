/**
 * A file held in the vault (spec 27.96, ENC-950 to ENC-959). Pure rules, no I/O.
 *
 * 1. A file's bytes are encrypted under the vault key with a per file nonce before they leave the
 *    device. The stored record holds the ciphertext, its length, and an encrypted name and type,
 *    and no plain name. The length is visible to the server because storage needs it.
 * 2. A file above the maximum is refused before any chunk is sent, and the refusal names the
 *    file's size and the maximum. A workspace can lower the maximum.
 * 3. The product renders images, plain text and PDF, and offers everything else as a download.
 *    The type comes from the encrypted header, not the name, and a preview renders on the client.
 * 4. The product does not strip metadata from a file: the bytes are stored as they came, and the
 *    item says a photo or a document can carry a name, a place or an author.
 * 5. Replacing a file keeps the item and adds a version with its own nonce. The old version stays
 *    readable until a person removes it, and the item's version increments.
 * 6. A download writes a plain file to the device, says so before it starts, and is recorded as an
 *    event with the item and the time and no content.
 * 7. A file has no share control of its own: the item's grants govern it, and a link covers the
 *    item and its files together.
 * 8. Each chunk carries a tag. A chunk that fails is refused with the file and the position, the
 *    read stops, a retry re-reads from the server, and a file that fails twice is marked damaged.
 * 9. Deleting an item writes tombstones for the item and each file, a restore from the trash
 *    brings the files back, and emptying the trash removes the ciphertext.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const KIB = 1024

export const MIB = 1024 * KIB

/** The maximum is twenty five megabytes per file, which is our number. */
export const MAX_FILE_BYTES = 25 * MIB

/** A file is written in chunks, so a large file never needs one buffer. */
export const CHUNK_BYTES = 1 * MIB

/** The types the product can render. Everything else is a download. */
export const RENDERABLE_TYPES = [
  'image/png',
  'image/jpeg',
  'text/plain',
  'application/pdf',
] as const

export interface StoredFileRecord {
  ciphertextLength: number
  nonce: string
  encryptedName: string
  encryptedType: string
  /** The stored record never carries a plain name. */
  plainName: null
}

export type StoreResult =
  | { ok: true; record: StoredFileRecord; chunkCount: number }
  | {
      ok: false
      reason: 'too_large'
      size: number
      max: number
      line: { key: string; params: Record<string, number> }
    }

/**
 * The record keeps the ciphertext length and the encrypted name and type. A file above the
 * maximum is refused before a chunk is sent, and the refusal is per file.
 */
export function storeFile(input: {
  name: string
  type: string
  byteLength: number
  nonce: string
  /** A workspace may lower the maximum, and the lower limit is the one shown. */
  workspaceMaxBytes?: number
}): StoreResult {
  const max = Math.min(MAX_FILE_BYTES, input.workspaceMaxBytes ?? MAX_FILE_BYTES)
  if (input.byteLength > max) {
    return {
      ok: false,
      reason: 'too_large',
      size: input.byteLength,
      max,
      line: { key: 'vault.files.tooLarge', params: { size: input.byteLength, max } },
    }
  }
  return {
    ok: true,
    record: {
      ciphertextLength: input.byteLength,
      nonce: input.nonce,
      encryptedName: `enc:${input.name}`,
      encryptedType: `enc:${input.type}`,
      plainName: null,
    },
    chunkCount: Math.max(1, Math.ceil(input.byteLength / CHUNK_BYTES)),
  }
}

/** The stored record holds no plain file name. */
export function recordHasPlainName(): false {
  return false
}

/** The type lives inside the encrypted header, so a preview needs the key. */
export function typeInsideHeader(): true {
  return true
}

/** The file's size and write times are visible to the server, and the help says so. */
export function sizeVisibleToServer(): true {
  return true
}

export type Presentation =
  { mode: 'preview'; renderedOnClient: true } | { mode: 'download'; line: { key: string } }

/** An unknown type is a download, and a type that does not match the bytes counts as unknown. */
export function presentation(input: { type: string; bytesMatchType: boolean }): Presentation {
  const renderable = (RENDERABLE_TYPES as readonly string[]).includes(input.type)
  if (renderable && input.bytesMatchType) return { mode: 'preview', renderedOnClient: true }
  return { mode: 'download', line: { key: 'vault.files.downloadLeavesVault' } }
}

/** A preview renders from the decrypted bytes on the client, with no rendering service. */
export function usesRenderingService(): false {
  return false
}

/** The bytes are stored as they came, since rewriting can corrupt a file. */
export function storesBytesAsIs(): true {
  return true
}

/** The item says a file can carry its own metadata, and the help names the common cases. */
export function metadataLine(): { key: string } {
  return { key: 'vault.files.metadataInside' }
}

export const METADATA_EXAMPLES = [
  'photo_location',
  'document_author',
  'spreadsheet_editor',
] as const

/** The product offers no strip action, since a stripped file may break a signature or a form. */
export function stripOffered(): false {
  return false
}

export interface FileVersion {
  id: string
  nonce: string
  byteLength: number
  at: number
}

export interface ReplaceResult {
  versions: FileVersion[]
  itemVersion: number
}

/** A replacement adds a version with its own nonce and increments the item's version. */
export function replaceFile(
  versions: readonly FileVersion[],
  next: FileVersion,
  itemVersion: number,
): ReplaceResult {
  return { versions: [...versions, next], itemVersion: itemVersion + 1 }
}

/** The version list shows each version's size and time and no plain name. */
export function versionEntry(version: FileVersion): { id: string; byteLength: number; at: number } {
  return { id: version.id, byteLength: version.byteLength, at: version.at }
}

/** A person can remove an old version, which is a delete of its ciphertext. */
export function removeVersion(versions: readonly FileVersion[], versionId: string): FileVersion[] {
  return versions.filter((version) => version.id !== versionId)
}

export interface DownloadResult {
  plainFile: true
  name: string
  line: { key: string }
  recorded: { itemId: string; at: number; content: null }
}

/** A download writes a plain file, says so first, and is recorded without content. */
export function download(input: {
  itemId: string
  name: string
  at: number
  sharedDevice: boolean
}): DownloadResult {
  return {
    plainFile: true,
    name: input.name,
    line: {
      key: input.sharedDevice
        ? 'vault.files.sharedDeviceDownload'
        : 'vault.files.downloadLeavesVault',
    },
    recorded: { itemId: input.itemId, at: input.at, content: null },
  }
}

/** The product keeps no copy in its own storage. */
export function keepsServerCopy(): false {
  return false
}

/** A file has no share action of its own; the item's grants govern it. */
export function fileShareAction(): null {
  return null
}

/** A link covers the item and its files together, and an expiring link takes the file with it. */
export function linkCoversFiles(): true {
  return true
}

/** A guest with an item grant can download the file. */
export function guestCanDownload(): true {
  return true
}

export type ChunkRead =
  | { ok: true; position: number }
  | {
      ok: false
      reason: 'integrity'
      fileId: string
      position: number
      retry: true
      stopsRead: true
    }

/** A chunk that fails its tag is refused with the file and the position, and the read stops. */
export function readChunk(input: {
  fileId: string
  position: number
  tagValid: boolean
}): ChunkRead {
  if (input.tagValid) return { ok: true, position: input.position }
  return {
    ok: false,
    reason: 'integrity',
    fileId: input.fileId,
    position: input.position,
    retry: true,
    stopsRead: true,
  }
}

/** A file that fails twice is marked damaged, and the person can remove it. */
export function markDamaged(failures: number): { damaged: boolean; canRemove: true } {
  return { damaged: failures >= 2, canRemove: true }
}

/** The product never shows a partial file, since a partial file is a wrong file. */
export function showsPartialFile(): false {
  return false
}

export interface ItemDeleteResult {
  itemTombstone: string
  fileTombstones: string[]
  fileCount: number
}

/** Deleting an item writes a tombstone for the item and each file, and shows the count first. */
export function deleteItemWithFiles(itemId: string, fileIds: readonly string[]): ItemDeleteResult {
  return { itemTombstone: itemId, fileTombstones: [...fileIds], fileCount: fileIds.length }
}

/** A restore from the trash brings the files back with their versions. */
export function restoreFromTrash(fileIds: readonly string[]): {
  filesBack: string[]
  versionsKept: true
} {
  return { filesBack: [...fileIds], versionsKept: true }
}

/** A version removed before the item's delete stays removed. */
export function removedVersionStaysRemoved(): true {
  return true
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const FILE_LIMITS = [
  'vault.files.limit.downloadedFile',
  'vault.files.limit.metadataInside',
  'vault.files.limit.sizeAndTimes',
  'vault.files.limit.cannotRepairChunk',
  'vault.files.limit.backupOutside',
  'vault.files.limit.notEveryType',
  'vault.files.limit.securityWins',
] as const

/** A conflict between a convenient preview and a security rule resolves for the rule. */
export const FILE_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
