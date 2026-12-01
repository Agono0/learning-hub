import { describe, expect, it } from 'vitest'

import {
  CHUNK_BYTES,
  FILE_CONFLICT_RULE,
  FILE_LIMITS,
  MAX_FILE_BYTES,
  METADATA_EXAMPLES,
  RENDERABLE_TYPES,
  deleteItemWithFiles,
  download,
  fileShareAction,
  guestCanDownload,
  keepsServerCopy,
  linkCoversFiles,
  markDamaged,
  metadataLine,
  presentation,
  readChunk,
  recordHasPlainName,
  removeVersion,
  removedVersionStaysRemoved,
  replaceFile,
  restoreFromTrash,
  showsPartialFile,
  sizeVisibleToServer,
  storeFile,
  storesBytesAsIs,
  stripOffered,
  typeInsideHeader,
  usesRenderingService,
  versionEntry,
  type FileVersion,
} from '../src/private-vault/files'

const at = 1_700_000_000_000
const mib = 1024 * 1024

describe('files: storage', () => {
  it('keeps the ciphertext length and the encrypted name and type, and no plain name', () => {
    const stored = storeFile({
      name: 'payroll.pdf',
      type: 'application/pdf',
      byteLength: 2048,
      nonce: 'n1',
    })
    expect(stored.ok).toBe(true)
    if (!stored.ok) return
    expect(stored.record.plainName).toBeNull()
    expect(stored.record.encryptedName).toBe('enc:payroll.pdf')
    expect(stored.record.encryptedType).toBe('enc:application/pdf')
    expect(stored.record.ciphertextLength).toBe(2048)
    expect(recordHasPlainName()).toBe(false)
    expect(typeInsideHeader()).toBe(true)
    expect(sizeVisibleToServer()).toBe(true)
  })

  it('refuses a file above the maximum before a chunk is sent', () => {
    expect(MAX_FILE_BYTES).toBe(25 * mib)
    const refused = storeFile({
      name: 'big.bin',
      type: 'application/octet-stream',
      byteLength: 26 * mib,
      nonce: 'n1',
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    expect(refused.reason).toBe('too_large')
    expect(refused.line.params.max).toBe(MAX_FILE_BYTES)
    expect(refused.size).toBe(26 * mib)
  })

  it('honours a lower workspace maximum and chunks a large file', () => {
    const lowered = storeFile({
      name: 'doc.pdf',
      type: 'application/pdf',
      byteLength: 6 * mib,
      nonce: 'n1',
      workspaceMaxBytes: 5 * mib,
    })
    expect(lowered.ok).toBe(false)
    const chunked = storeFile({
      name: 'doc.pdf',
      type: 'application/pdf',
      byteLength: 3 * mib,
      nonce: 'n1',
    })
    if (!chunked.ok) throw new Error('expected store')
    expect(chunked.chunkCount).toBe(Math.ceil((3 * mib) / CHUNK_BYTES))
  })
})

describe('files: presentation', () => {
  it('renders a known type on the client and offers a download otherwise', () => {
    expect(RENDERABLE_TYPES).toContain('application/pdf')
    expect(presentation({ type: 'application/pdf', bytesMatchType: true })).toEqual({
      mode: 'preview',
      renderedOnClient: true,
    })
    expect(presentation({ type: 'application/zip', bytesMatchType: true }).mode).toBe('download')
    expect(presentation({ type: 'application/pdf', bytesMatchType: false }).mode).toBe('download')
    expect(usesRenderingService()).toBe(false)
  })
})

describe('files: metadata inside a file', () => {
  it('stores the bytes as they came and says a file can carry metadata', () => {
    expect(storesBytesAsIs()).toBe(true)
    expect(metadataLine()).toEqual({ key: 'vault.files.metadataInside' })
    expect(METADATA_EXAMPLES).toHaveLength(3)
    expect(stripOffered()).toBe(false)
  })
})

describe('files: a replaced file', () => {
  const first: FileVersion = { id: 'v1', nonce: 'n1', byteLength: 100, at }
  const second: FileVersion = { id: 'v2', nonce: 'n2', byteLength: 200, at: at + 1000 }

  it('adds a version with its own nonce and increments the item version', () => {
    const replaced = replaceFile([first], second, 3)
    expect(replaced.versions).toHaveLength(2)
    expect(replaced.itemVersion).toBe(4)
    expect(replaced.versions[1].nonce).toBe('n2')
    expect(versionEntry(second)).toEqual({ id: 'v2', byteLength: 200, at: at + 1000 })
  })

  it('removes an old version', () => {
    expect(removeVersion([first, second], 'v1')).toEqual([second])
    expect(removedVersionStaysRemoved()).toBe(true)
  })
})

describe('files: a download', () => {
  it('writes a plain file, says so, and records the event without content', () => {
    const plain = download({ itemId: 'item-1', name: 'payroll.pdf', at, sharedDevice: false })
    expect(plain.plainFile).toBe(true)
    expect(plain.line).toEqual({ key: 'vault.files.downloadLeavesVault' })
    expect(plain.recorded).toEqual({ itemId: 'item-1', at, content: null })
    expect(download({ itemId: 'item-1', name: 'x', at, sharedDevice: true }).line.key).toBe(
      'vault.files.sharedDeviceDownload',
    )
    expect(keepsServerCopy()).toBe(false)
  })
})

describe('files: sharing', () => {
  it('has no share action of its own and follows the item grants', () => {
    expect(fileShareAction()).toBeNull()
    expect(linkCoversFiles()).toBe(true)
    expect(guestCanDownload()).toBe(true)
  })
})

describe('files: integrity', () => {
  it('refuses a bad chunk, stops the read and marks a twice failed file damaged', () => {
    expect(readChunk({ fileId: 'f1', position: 3, tagValid: true })).toEqual({
      ok: true,
      position: 3,
    })
    const bad = readChunk({ fileId: 'f1', position: 3, tagValid: false })
    expect(bad).toMatchObject({
      ok: false,
      reason: 'integrity',
      position: 3,
      retry: true,
      stopsRead: true,
    })
    expect(markDamaged(1).damaged).toBe(false)
    expect(markDamaged(2)).toEqual({ damaged: true, canRemove: true })
    expect(showsPartialFile()).toBe(false)
  })
})

describe('files: a deleted item', () => {
  it('writes tombstones for the item and each file and restores them from the trash', () => {
    const deleted = deleteItemWithFiles('item-1', ['f1', 'f2'])
    expect(deleted.itemTombstone).toBe('item-1')
    expect(deleted.fileTombstones).toEqual(['f1', 'f2'])
    expect(deleted.fileCount).toBe(2)
    expect(restoreFromTrash(['f1', 'f2'])).toEqual({ filesBack: ['f1', 'f2'], versionsKept: true })
  })
})

describe('files: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(FILE_LIMITS).toHaveLength(7)
    expect(new Set(FILE_LIMITS).size).toBe(7)
    expect(FILE_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
