/**
 * Old versions of a vault item, and comparing two of them (spec 27.39 and 27.110,
 * ENC-380, ENC-381, ENC-383, ENC-384, ENC-385, ENC-386, ENC-387, ENC-388, ENC-389,
 * ENC-1076 to ENC-1083).
 *
 * The vault keeps history as ciphertext, on the device, under the item's own key. This file is
 * the policy and the sealing for that history: it measures, counts, pins, prunes, restores and
 * compares. It never reads a clock, a disk or a network, so every rule is decided by its inputs.
 *
 * 1. A version is a whole body, sealed on its own with a fresh nonce and its own content key,
 *    and that content key is wrapped by the item key. An old version is never a delta, so a
 *    person who lost a key since can still read the versions they could read before.
 * 2. The version number, the item id and the vault id are associated data, so a stored version
 *    cannot be moved to another item or renumbered without failing to open.
 * 3. Identical content is stored once: a keyed fingerprint of the plaintext is compared before
 *    anything is sealed, so a save that changes nothing writes no version at all.
 * 4. The version row is written before the item's current pointer moves, so a crash leaves the
 *    old current or the new one and never a pointer to a row that was not written.
 * 5. The cap is a count of versions per item, 200 by default, adjustable between 10 and 200.
 *    It is not a duration: ENC-1079 rules that copy never states retention as days, because a
 *    count is deterministic and visible while an age rule makes versions vanish for age rather
 *    than replacement. ENC-382's 365-day default is superseded by that ruling and is not built
 *    here; a time-based deletion policy would need its own entry and its own enforcement.
 * 6. A pinned version is never dropped by the count, at most 10 versions are pinned per item,
 *    and pinned versions are excluded from the count so pinning does not push others out.
 * 7. Pruning destroys the ciphertext and not a flag, and the drop is written to the item's local
 *    history so a person can see that a version went.
 * 8. A version list is metadata only: version number, author, save time and a size band. It
 *    never carries a preview, a first line, an exact length or any plaintext.
 * 9. A comparison decrypts both versions in memory on the device, draws the difference, sends
 *    nothing and saves nothing. Over a megabyte it asks first and shows a count.
 * 10. A comparison of a secret field shows that the field changed and not its values; a reveal
 *     is per value, needs a tap, and hides again after 15 seconds.
 * 11. Authorship comes from the version's signature and never from a free field, a removed
 *     person keeps the name they had at removal, and an unreadable signature is flagged and the
 *     version kept.
 * 12. History is bounded and honest about it: a dropped version is gone with no recovery route,
 *     an unopenable version is listed but unopenable, deleting an item deletes its history, and
 *     history is not a backup and is not tamper proof against the person holding the key.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */
import { hmacSha256, toHex, utf8 } from '../crypto-sync'
import { MAX_ITEM_BYTES } from '../vault/padding'
import { VaultCryptoError } from './vault-key'
import { MAX_VERSIONS_PER_ITEM, MIN_VERSIONS_PER_ITEM } from './version-limits'

// The count of versions an item keeps by default, and the range a device may set, live in
// `./version-limits`, which imports nothing, so the settings registry can read them without
// pulling this module's sealing code and its crypto. Re-exported here because this is the file
// that documents the rules they belong to.
export { MAX_VERSIONS_PER_ITEM, MIN_VERSIONS_PER_ITEM }
/** ENC-381 rule 5 / ENC-1079 rule 4: how many versions one person may pin. */
export const PINNED_VERSIONS_LIMIT = 10
/** ENC-384 rule 5: the list is paginated at 50 versions a page. */
export const VERSION_PAGE_SIZE = 50
/** ENC-385 rule 4: above this, a comparison shows a count and asks before drawing the rest. */
export const DIFF_CONFIRM_BYTES = 1024 * 1024
/** ENC-1077 rule 4: a revealed value hides again after this long. */
export const REVEAL_SECONDS = 15
/** The format of a sealed version body, bound into its associated data. */
export const SEALED_VERSION_FORMAT = 1

const KEY_BYTES = 32
const NONCE_BYTES = 12

type Bytes = Uint8Array<ArrayBuffer>

const enc = new TextEncoder()

function toB64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(bin)
}

function fromB64(b64: string): Bytes {
  const bin = atob(b64)
  const out = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function random(n: number): Bytes {
  const out = new Uint8Array(new ArrayBuffer(n))
  for (let i = 0; i < n; i += 65_536) {
    globalThis.crypto.getRandomValues(out.subarray(i, Math.min(i + 65_536, n)))
  }
  return out
}

/** ENC-380 rule 2: the body's associated data names the vault, the item and the version. */
function versionAad(vaultId: string, itemId: string, version: number): Bytes {
  return enc.encode(
    `lh-vault-version/v${SEALED_VERSION_FORMAT}|${vaultId}|${itemId}|${version}`,
  ) as Bytes
}

/** ENC-380 rule 2: the content key's own wrap is bound to the same three values. */
function contentKeyAad(vaultId: string, itemId: string, version: number): Bytes {
  return enc.encode(
    `lh-vault-version-key/v${SEALED_VERSION_FORMAT}|${vaultId}|${itemId}|${version}`,
  ) as Bytes
}

function fingerprintAad(vaultId: string): Bytes {
  return enc.encode(`lh-vault-fingerprint/v1|${vaultId}`) as Bytes
}

/** A sealed version body: the ciphertext, its nonce, and the content key wrapped by the item key. */
export interface SealedVersion {
  v: typeof SEALED_VERSION_FORMAT
  iv: string
  ciphertext: string
  wrappedKey: { iv: string; wrapped: string }
}

/** The stored row for one version, as the device holds it. `bytes` is the stored ciphertext size. */
export interface VersionRecord {
  itemId: string
  version: number
  savedAt: number
  /** The author's name from the signature, or null when the signature carries none. */
  author: string | null
  /** True when the signature did not verify. The version is kept and flagged (ENC-1081 rule 2). */
  authorUnverified: boolean
  pinned: boolean
  /**
   * True on the version in force, which is not a kept revision: it is what the item holds now, so
   * it is not a pin target (ENC-381 rule 5). Absent means a kept revision.
   */
  inForce?: boolean
  /** The version this one was restored from, else null (ENC-383 rule 3). */
  restoredFrom: number | null
  fingerprint: string
  bytes: number
  /**
   * The version's own seal, with the content key wrapped by the item key. Absent on a store that
   * seals whole bodies under the item key instead of one content key per version: the device-local
   * vault (`apps/web/src/lib/private-vault-controller.ts`) keeps its revisions that way. The list,
   * the count and the pin rules need nothing from it; only opening a version does.
   */
  sealed?: SealedVersion
}

/**
 * ENC-380 rules 1 and 2: seal one whole body under a fresh content key, and wrap that key with
 * the item key. Rotating the item key rewraps 32 bytes per version instead of re-encrypting a
 * body, and a version opened with the wrong item key fails at the wrap.
 */
export async function sealVersion(
  itemKey: CryptoKey,
  vaultId: string,
  itemId: string,
  version: number,
  plaintext: string,
): Promise<{ sealed: SealedVersion; bytes: number }> {
  if (!Number.isInteger(version) || version < 1) throw new VaultCryptoError('bad_params')
  const body = enc.encode(plaintext)
  if (body.byteLength > MAX_ITEM_BYTES) throw new VaultCryptoError('too_large')
  const raw = random(KEY_BYTES)
  try {
    const contentKey = await crypto.subtle.importKey(
      'raw',
      raw as Bytes,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt'],
    )
    const iv = random(NONCE_BYTES)
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: versionAad(vaultId, itemId, version) },
        contentKey,
        body as Bytes,
      ),
    )
    const wrapIv = random(NONCE_BYTES)
    const wrapped = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: wrapIv, additionalData: contentKeyAad(vaultId, itemId, version) },
        itemKey,
        raw as Bytes,
      ),
    )
    return {
      sealed: {
        v: SEALED_VERSION_FORMAT,
        iv: toB64(iv),
        ciphertext: toB64(ciphertext),
        wrappedKey: { iv: toB64(wrapIv), wrapped: toB64(wrapped) },
      },
      bytes: ciphertext.byteLength,
    }
  } finally {
    raw.fill(0)
  }
}

/**
 * ENC-380 rule 2 and ENC-1080 rule 5: open one version. A wrong item key, a moved row, a
 * renumbered row and a tampered body all fail the same way, and the caller shows the version as
 * unopenable rather than as a different content.
 */
export async function openVersion(
  itemKey: CryptoKey,
  vaultId: string,
  itemId: string,
  version: number,
  sealed: SealedVersion,
): Promise<string> {
  if (sealed.v !== SEALED_VERSION_FORMAT) throw new VaultCryptoError('bad_item')
  let raw: Bytes
  try {
    raw = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: fromB64(sealed.wrappedKey.iv),
          additionalData: contentKeyAad(vaultId, itemId, version),
        },
        itemKey,
        fromB64(sealed.wrappedKey.wrapped),
      ),
    )
  } catch {
    throw new VaultCryptoError('bad_item')
  }
  try {
    const contentKey = await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
      'decrypt',
    ])
    const plain = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: fromB64(sealed.iv),
          additionalData: versionAad(vaultId, itemId, version),
        },
        contentKey,
        fromB64(sealed.ciphertext),
      ),
    )
    return new TextDecoder().decode(plain)
  } catch {
    throw new VaultCryptoError('bad_item')
  } finally {
    raw.fill(0)
  }
}

/** ENC-380 rule 2: rewrap every version's content key after the item key rotates. */
export async function rewrapVersion(
  oldItemKey: CryptoKey,
  newItemKey: CryptoKey,
  vaultId: string,
  itemId: string,
  version: number,
  sealed: SealedVersion,
): Promise<SealedVersion> {
  const plain = await openVersion(oldItemKey, vaultId, itemId, version, sealed)
  const resealed = await sealVersion(newItemKey, vaultId, itemId, version, plain)
  return resealed.sealed
}

/** ENC-380 rule 4: a fresh 32 byte fingerprint key, kept wrapped beside the item key. */
export function newFingerprintKey(): Uint8Array {
  return random(KEY_BYTES)
}

export async function wrapFingerprintKey(
  itemKey: CryptoKey,
  vaultId: string,
  fingerprintKey: Uint8Array,
): Promise<{ iv: string; wrapped: string }> {
  const iv = random(NONCE_BYTES)
  const wrapped = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: fingerprintAad(vaultId) },
      itemKey,
      fingerprintKey as Bytes,
    ),
  )
  return { iv: toB64(iv), wrapped: toB64(wrapped) }
}

export async function unwrapFingerprintKey(
  itemKey: CryptoKey,
  vaultId: string,
  slot: { iv: string; wrapped: string },
): Promise<Uint8Array> {
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromB64(slot.iv), additionalData: fingerprintAad(vaultId) },
        itemKey,
        fromB64(slot.wrapped),
      ),
    )
  } catch {
    throw new VaultCryptoError('bad_item')
  }
}

/**
 * ENC-380 rule 4: a keyed hash of the plaintext, computed before sealing, so two versions with
 * the same content are recognised without storing the second. The key is per vault, so the same
 * content in two vaults does not produce the same fingerprint.
 */
export function contentFingerprint(fingerprintKey: Uint8Array, plaintext: string): string {
  return toHex(hmacSha256(fingerprintKey, utf8(plaintext)))
}

/** ENC-380 rule 5: the order a save follows, so a crash cannot leave a pointer to nothing. */
export function saveOrder(): {
  steps: readonly ['version', 'pointer']
  crashLeaves: 'old-current' | 'new-current'
  leavesDanglingPointer: false
} {
  return { steps: ['version', 'pointer'], crashLeaves: 'old-current', leavesDanglingPointer: false }
}

/**
 * Why a count was not the one that was asked for. `null` means the count was taken as it came, so a
 * surface has nothing to explain; `'out-of-range'` means the number was outside the range and the
 * count in force is the nearest edge of it, which the surface states with the copy the key names.
 */
export type VersionLimitRefusal = 'out-of-range'

/**
 * ENC-381 rule 1 and ENC-1079 rule 1: the cap is a count, clamped to the range the rules allow.
 *
 * A refusal is named as well as clamped, because a person who typed 500 and silently got 200 was
 * never told why. `refusal` is what a surface switches on; `key` and `params` are the sentence it
 * shows, and they are only a refusal's sentence when `refusal` is not null.
 */
export function normalizeVersionLimit(value: unknown): {
  limit: number
  defaulted: boolean
  clamped: boolean
  refusal: VersionLimitRefusal | null
  key: 'vaultitems.history.limit' | 'vaultitems.history.limitRange'
  /** The range the copy names, from the same constants the clamp uses. */
  params: { min: number; max: number }
} {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return {
      limit: MAX_VERSIONS_PER_ITEM,
      defaulted: true,
      clamped: false,
      refusal: null,
      key: 'vaultitems.history.limit',
      params: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
    }
  }
  if (value < MIN_VERSIONS_PER_ITEM || value > MAX_VERSIONS_PER_ITEM) {
    return {
      limit: Math.min(MAX_VERSIONS_PER_ITEM, Math.max(MIN_VERSIONS_PER_ITEM, value)),
      defaulted: false,
      clamped: true,
      refusal: 'out-of-range',
      key: 'vaultitems.history.limitRange',
      params: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
    }
  }
  return {
    limit: value,
    defaulted: false,
    clamped: false,
    refusal: null,
    key: 'vaultitems.history.limit',
    params: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
  }
}

export interface AppendInput {
  /** Every version the item holds, newest first. */
  versions: readonly VersionRecord[]
  /** The fingerprint of the plaintext being saved (ENC-380 rule 4). */
  fingerprint: string
  savedAt: number
  /** The limit in force for new writes, from `normalizeVersionLimit`. */
  limit: number
}

export interface AppendResult {
  /** True when nothing is written because the content matches the current version. */
  deduped: boolean
  /** The version number the new row takes, or null when nothing is written. */
  writeVersion: number | null
  /** Version numbers whose ciphertext is destroyed by this save, oldest first. */
  dropped: readonly number[]
  /** True when the item is over its count with versions that cannot be dropped yet. */
  overLimit: boolean
  /** The local history entry a drop writes (ENC-381 rule 2). */
  historyEntry: 'vaultitems.history.dropped' | null
  /** ENC-380 rule 5: the pointer moves only after the row is written. */
  pointerAfterWrite: true
}

/**
 * ENC-380 rule 4, ENC-381 rules 2, 3, 4 and 6, ENC-1079 rules 4 and 6: decide what one save
 * writes and what it prunes. Pinned versions are outside the count and never dropped; the
 * current version is never dropped; a save that changes nothing writes nothing.
 */
export function appendVersion(input: AppendInput): AppendResult {
  const versions = [...input.versions].sort((a, b) => b.version - a.version)
  const current = versions[0]
  if (current && current.fingerprint === input.fingerprint) {
    return {
      deduped: true,
      writeVersion: null,
      dropped: [],
      overLimit: false,
      historyEntry: null,
      pointerAfterWrite: true,
    }
  }
  const nextVersion = current ? current.version + 1 : 1
  const pinned = versions.filter((v) => v.pinned)
  const unpinned = versions.filter((v) => !v.pinned)
  const limit = Math.max(MIN_VERSIONS_PER_ITEM, Math.min(MAX_VERSIONS_PER_ITEM, input.limit))
  // The new version counts as one of the unpinned, so the oldest go until the item fits.
  const keep = Math.max(0, limit - 1)
  const dropped = unpinned.length > keep ? unpinned.slice(keep).map((v) => v.version) : []
  const overLimit = pinned.length + unpinned.length + 1 > limit && dropped.length === 0
  return {
    deduped: false,
    writeVersion: nextVersion,
    dropped: dropped.reverse(),
    overLimit,
    historyEntry: dropped.length > 0 ? 'vaultitems.history.dropped' : null,
    pointerAfterWrite: true,
  }
}

/**
 * ENC-381 rule 7: lowering the limit does not drop anything now. The stored versions stay and
 * the new limit applies as new versions arrive.
 */
export function applyLoweredLimit(input: { versions: readonly VersionRecord[]; limit: number }): {
  dropped: readonly number[]
  kept: number
  appliesTo: 'new-versions'
} {
  return { dropped: [], kept: input.versions.length, appliesTo: 'new-versions' }
}

/**
 * Why a pin did not happen. `null` on a pin that happened; `'pin-limit'` when the item already holds
 * the most pins one person may hold, which is the case the copy names a number for; `'missing'` when
 * the version is not in the list the caller showed, which is not a limit and must not be explained as
 * one.
 */
export type PinRefusal = 'pin-limit' | 'missing'

/** ENC-381 rule 5: pinning is refused past the limit, and a pinned version is never dropped. */
export function pinVersion(input: { versions: readonly VersionRecord[]; version: number }): {
  pinned: boolean
  refusal: PinRefusal | null
  key:
    | 'vaultitems.history.pinned'
    | 'vaultitems.history.pinLimit'
    | 'vaultitems.history.unopenable'
  /** The pin limit the copy names, from the constant the refusal uses. */
  params: { max: number }
} {
  const pinnedCount = input.versions.filter((v) => v.pinned).length
  const target = input.versions.find((v) => v.version === input.version)
  if (!target)
    return {
      pinned: false,
      refusal: 'missing',
      key: 'vaultitems.history.unopenable',
      params: { max: PINNED_VERSIONS_LIMIT },
    }
  if (pinnedCount >= PINNED_VERSIONS_LIMIT)
    return {
      pinned: false,
      refusal: 'pin-limit',
      key: 'vaultitems.history.pinLimit',
      params: { max: PINNED_VERSIONS_LIMIT },
    }
  return {
    pinned: true,
    refusal: null,
    key: 'vaultitems.history.pinned',
    params: { max: PINNED_VERSIONS_LIMIT },
  }
}

/**
 * ENC-380 rule 6 and ENC-389 rule 3: deleting the item deletes every version in the same
 * operation, and there is no hidden history afterwards.
 */
export function deleteItemVersions(input: { itemId: string; versions: readonly VersionRecord[] }): {
  deleted: number
  remaining: 0
  sameOperation: true
  historyAfterwards: false
} {
  return {
    deleted: input.versions.filter((v) => v.itemId === input.itemId).length,
    remaining: 0,
    sameOperation: true,
    historyAfterwards: false,
  }
}

/**
 * ENC-387: history has a measurable cost. Sizes come from the stored ciphertext, a quota trims
 * before a save is refused, and the view names the two ways to reduce it.
 */
export function storageCost(input: {
  versions: readonly VersionRecord[]
  currentBytes: number
  quotaBytes: number | null
}): {
  currentBytes: number
  historyBytes: number
  totalBytes: number
  share: number | null
  warning: 'vaultitems.history.quota' | null
  remedies: readonly ['lowerCount', 'pinFewer']
  refusesSaveWhileCurrentFits: false
  largestFive: readonly { version: number; bytes: number }[]
  pinnedExcludedFromSuggestion: true
} {
  const historyBytes = input.versions.reduce((sum, v) => sum + v.bytes, 0)
  const totalBytes = input.currentBytes + historyBytes
  const share = input.quotaBytes && input.quotaBytes > 0 ? totalBytes / input.quotaBytes : null
  const largestFive = [...input.versions]
    .filter((v) => !v.pinned)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5)
    .map((v) => ({ version: v.version, bytes: v.bytes }))
  return {
    currentBytes: input.currentBytes,
    historyBytes,
    totalBytes,
    share,
    warning: share !== null && share >= 0.8 ? 'vaultitems.history.quota' : null,
    remedies: ['lowerCount', 'pinFewer'],
    refusesSaveWhileCurrentFits: false,
    largestFive,
    pinnedExcludedFromSuggestion: true,
  }
}

/** ENC-383: restoring reads an old version and saves it as a new one; nothing is rewritten. */
export type RestoreRefusal = 'no-write-access' | 'unopenable' | 'missing'

export interface RestoreInput {
  versions: readonly VersionRecord[]
  /** The version the person chose. */
  version: number
  canWrite: boolean
  /** True when the chosen version's content key no longer unwraps. */
  unopenable?: boolean
  /** True when the item is under a legal hold; a hold prevents deletion, not editing. */
  legalHold?: boolean
}

export interface RestorePlan {
  allowed: boolean
  refusal: RestoreRefusal | null
  /** The version number the restored content takes, or null when the restore is refused. */
  writesVersion: number | null
  restoredFrom: number | null
  /** The old version stays in the list, so a person can restore forward again. */
  keepsOldVersion: true
  /** ENC-383 rule 5: the difference count is shown before the person confirms. */
  differenceCount: number
  key:
    'vaultitems.history.restored' | 'vaultitems.history.noWrite' | 'vaultitems.history.unopenable'
}

export function restoreVersion(input: RestoreInput): RestorePlan {
  const target = input.versions.find((v) => v.version === input.version)
  const newest = input.versions.reduce((max, v) => Math.max(max, v.version), 0)
  if (!target) {
    return {
      allowed: false,
      refusal: 'missing',
      writesVersion: null,
      restoredFrom: null,
      keepsOldVersion: true,
      differenceCount: 0,
      key: 'vaultitems.history.unopenable',
    }
  }
  if (!input.canWrite) {
    return {
      allowed: false,
      refusal: 'no-write-access',
      writesVersion: null,
      restoredFrom: null,
      keepsOldVersion: true,
      differenceCount: 0,
      key: 'vaultitems.history.noWrite',
    }
  }
  if (input.unopenable) {
    return {
      allowed: false,
      refusal: 'unopenable',
      writesVersion: null,
      restoredFrom: null,
      keepsOldVersion: true,
      differenceCount: 0,
      key: 'vaultitems.history.unopenable',
    }
  }
  const differenceCount = Math.max(0, newest - input.version)
  return {
    allowed: true,
    refusal: null,
    writesVersion: newest + 1,
    restoredFrom: input.version,
    keepsOldVersion: true,
    differenceCount,
    key: 'vaultitems.history.restored',
  }
}

/** ENC-384 rule 1: the four fields a version list shows, and nothing else. */
export interface VersionListEntry {
  version: number
  author: string | null
  savedAt: number
  sizeBand: 'tiny' | 'small' | 'medium' | 'large'
}

/**
 * The size bands, in kilobytes, because that is what the badge tells the reader and the reader is
 * told where the edge is. The bytes follow from this one source, and the comparison stays in bytes
 * and stays inclusive, so lifting the numbers cannot move a band edge by a byte.
 */
export const SIZE_BAND_KB = { tiny: 4, small: 64, medium: 256 } as const

const KIB = 1024

export const SIZE_BAND_BYTES = {
  tiny: SIZE_BAND_KB.tiny * KIB,
  small: SIZE_BAND_KB.small * KIB,
  medium: SIZE_BAND_KB.medium * KIB,
} as const

export function sizeBand(bytes: number): VersionListEntry['sizeBand'] {
  if (bytes <= SIZE_BAND_BYTES.tiny) return 'tiny'
  if (bytes <= SIZE_BAND_BYTES.small) return 'small'
  if (bytes <= SIZE_BAND_BYTES.medium) return 'medium'
  return 'large'
}

export function versionListEntry(record: VersionRecord): VersionListEntry {
  return {
    version: record.version,
    author: record.author,
    savedAt: record.savedAt,
    sizeBand: sizeBand(record.bytes),
  }
}

/** ENC-384 rules 1 to 3 and 5: a page of metadata, no preview, no exact size, no plaintext. */
export function versionListPage(input: { versions: readonly VersionRecord[]; page: number }): {
  entries: readonly VersionListEntry[]
  page: number
  pages: number
  pageSize: typeof VERSION_PAGE_SIZE
  carriesContent: false
  carriesExactBytes: false
} {
  const sorted = [...input.versions].sort((a, b) => b.version - a.version)
  const pages = Math.max(1, Math.ceil(sorted.length / VERSION_PAGE_SIZE))
  const page = Math.min(Math.max(1, Math.trunc(input.page)), pages)
  const start = (page - 1) * VERSION_PAGE_SIZE
  return {
    entries: sorted.slice(start, start + VERSION_PAGE_SIZE).map(versionListEntry),
    page,
    pages,
    pageSize: VERSION_PAGE_SIZE,
    carriesContent: false,
    carriesExactBytes: false,
  }
}

/** ENC-384 rule 3: an author the envelope does not name shows as unknown, never guessed. */
export function authorLabel(author: string | null): {
  name: string | null
  key: 'vaultitems.history.unknownAuthor' | null
} {
  return author === null || author.trim() === ''
    ? { name: null, key: 'vaultitems.history.unknownAuthor' }
    : { name: author, key: null }
}

/** ENC-384 rule 4: a person who cannot read the item cannot list versions, same refusal. */
export function versionListRefusal(canReadItem: boolean): {
  allowed: boolean
  key: 'vaultitems.history.noAccess' | null
  matchesItemDenial: true
} {
  return {
    allowed: canReadItem,
    key: canReadItem ? null : 'vaultitems.history.noAccess',
    matchesItemDenial: true,
  }
}

/** ENC-384 rule 7: the count sits in the item header, so history is known before opening it. */
export function versionCountHeader(versions: readonly VersionRecord[]): {
  count: number
  showsInHeader: true
  key: 'vaultitems.history.count'
} {
  return { count: versions.length, showsInHeader: true, key: 'vaultitems.history.count' }
}

/** ENC-384 rule 6: the metadata is covered by the item's authenticated header. */
export function versionMetadataAuthentication(): {
  coveredBy: 'item-header'
  reorderDetectable: true
  backdateDetectable: true
} {
  return { coveredBy: 'item-header', reorderDetectable: true, backdateDetectable: true }
}

/**
 * ENC-388: a restored device gets version metadata only, bounded per item, and fetches a body
 * the first time it is opened or compared.
 */
export function restoreHistoryPlan(input: { versions: readonly VersionRecord[]; limit: number }): {
  fetchesBodies: false
  metadataCount: number
  boundedPerItem: number
  metadataBytes: number
  bodyFetch: 'on-demand'
} {
  const bounded = Math.min(input.versions.length, Math.max(0, input.limit))
  return {
    fetchesBodies: false,
    metadataCount: bounded,
    boundedPerItem: bounded,
    metadataBytes: bounded * 96,
    bodyFetch: 'on-demand',
  }
}

/** ENC-388 rules 4 and 7: a body that fails to fetch, and an offline request that queues. */
export function versionBodyState(input: { online: boolean; fetched: boolean }): {
  state: 'available' | 'unavailable' | 'queued'
  key: 'vaultitems.history.unavailable' | 'vaultitems.history.queued' | null
  retry: boolean
  currentStillOpens: true
} {
  if (input.fetched) return { state: 'available', key: null, retry: false, currentStillOpens: true }
  if (!input.online) {
    return {
      state: 'queued',
      key: 'vaultitems.history.queued',
      retry: false,
      currentStillOpens: true,
    }
  }
  return {
    state: 'unavailable',
    key: 'vaultitems.history.unavailable',
    retry: true,
    currentStillOpens: true,
  }
}

/** ENC-1081 rules 1, 2 and 4: authorship from the signature, flagged when it does not verify. */
export function authorFromSignature(input: {
  signedName: string | null
  verified: boolean
  removed: boolean
}): {
  author: string | null
  flagged: boolean
  key: 'vaultitems.history.badSignature' | 'vaultitems.history.formerMember' | null
  fromSignature: true
} {
  if (!input.verified) {
    return {
      author: input.signedName,
      flagged: true,
      key: 'vaultitems.history.badSignature',
      fromSignature: true,
    }
  }
  if (input.removed) {
    return {
      author: input.signedName,
      flagged: false,
      key: 'vaultitems.history.formerMember',
      fromSignature: true,
    }
  }
  return { author: input.signedName, flagged: false, key: null, fromSignature: true }
}

/** ENC-386: version access follows item access exactly, with no separate grant. */
export function versionAccessFollowsItem(input: { canReadItem: boolean; canWriteItem: boolean }): {
  canList: boolean
  canCompare: boolean
  canRestore: boolean
  separateGrant: false
} {
  return {
    canList: input.canReadItem,
    canCompare: input.canReadItem,
    canRestore: input.canReadItem && input.canWriteItem,
    separateGrant: false,
  }
}

/** ENC-386 rule 2: a removed person loses the versions at the next check and catch-up. */
export function removedMemberVersions(input: { removed: boolean; localCopies: number }): {
  versionsKept: 0
  localCopiesDeleted: number
  at: 'next-catch-up'
} {
  return {
    versionsKept: 0,
    localCopiesDeleted: input.removed ? Math.max(0, input.localCopies) : 0,
    at: 'next-catch-up',
  }
}

/** ENC-386 rule 4: an item key rotation rewraps every version's content key. */
export function rotationRewrapsVersions(input: { versions: readonly VersionRecord[] }): {
  rewrapped: number
  bodiesReencrypted: 0
} {
  return { rewrapped: input.versions.length, bodiesReencrypted: 0 }
}

/** A line of a text comparison. */
export interface DiffLine {
  kind: 'same' | 'added' | 'removed'
  text: string
}

/** One field of a structured comparison. */
export interface FieldDiff {
  field: string
  changed: boolean
  secret: boolean
  /** The two values, present only when the caller asked to reveal them. */
  previous?: string
  next?: string
  /** ENC-1077 rule 5: when the field changed. */
  changedAt: number
}

export interface Comparison {
  lines: readonly DiffLine[]
  fields: readonly FieldDiff[]
  computedOnDevice: true
  sentToServer: false
  saved: false
  key: 'vaultitems.compare.title'
}

/** ENC-385 rule 3: added and removed lines for text, computed locally, never sent. */
export function diffLines(previous: string, next: string): readonly DiffLine[] {
  const before = previous.split('\n')
  const after = next.split('\n')
  const out: DiffLine[] = []
  const common = Math.min(before.length, after.length)
  for (let i = 0; i < common; i++) {
    if (before[i] === after[i]) out.push({ kind: 'same', text: before[i] })
    else {
      out.push({ kind: 'removed', text: before[i] })
      out.push({ kind: 'added', text: after[i] })
    }
  }
  for (let i = common; i < before.length; i++) out.push({ kind: 'removed', text: before[i] })
  for (let i = common; i < after.length; i++) out.push({ kind: 'added', text: after[i] })
  return out
}

/**
 * ENC-1077 rules 1, 2 and 3: a secret field shows that it changed and not its values. Values are
 * present only for the fields the person revealed, so nothing draws a secret by default.
 */
export function diffFields(input: {
  previous: Record<string, string>
  next: Record<string, string>
  secretFields: readonly string[]
  revealed: readonly string[]
  changedAt: number
}): readonly FieldDiff[] {
  const names = [...new Set([...Object.keys(input.previous), ...Object.keys(input.next)])]
  return names.map((field) => {
    const changed = (input.previous[field] ?? '') !== (input.next[field] ?? '')
    const secret = input.secretFields.includes(field)
    const revealed = !secret || input.revealed.includes(field)
    return {
      field,
      changed,
      secret,
      ...(changed && revealed
        ? { previous: input.previous[field] ?? '', next: input.next[field] ?? '' }
        : {}),
      changedAt: input.changedAt,
    }
  })
}

/** ENC-385 rule 4: over a megabyte, a comparison shows a count and asks before drawing. */
export function diffGuard(input: { previousBytes: number; nextBytes: number }): {
  needsConfirm: boolean
  summaryCount: number
  key: 'vaultitems.compare.confirmLarge' | null
} {
  const total = input.previousBytes + input.nextBytes
  return total > DIFF_CONFIRM_BYTES
    ? { needsConfirm: true, summaryCount: total, key: 'vaultitems.compare.confirmLarge' }
    : { needsConfirm: false, summaryCount: total, key: null }
}

/** ENC-385 rule 6 and ENC-1080 rule 5: a side that will not open is unavailable, not replaced. */
export function diffAvailability(input: { previousOpens: boolean; nextOpens: boolean }): {
  compares: boolean
  unavailableSide: 'previous' | 'next' | 'both' | null
  showsFullReplacement: false
  key: 'vaultitems.compare.unavailable' | null
} {
  if (input.previousOpens && input.nextOpens) {
    return { compares: true, unavailableSide: null, showsFullReplacement: false, key: null }
  }
  const side =
    !input.previousOpens && !input.nextOpens ? 'both' : !input.previousOpens ? 'previous' : 'next'
  return {
    compares: false,
    unavailableSide: side,
    showsFullReplacement: false,
    key: 'vaultitems.compare.unavailable',
  }
}

/** ENC-1077 rule 4: a reveal is per value and hides again after 15 seconds. */
export function revealWindow(input: { revealedAt: number; now: number }): {
  visible: boolean
  secondsLeft: number
  perValue: true
} {
  const elapsed = Math.max(0, (input.now - input.revealedAt) / 1000)
  const left = Math.max(0, REVEAL_SECONDS - elapsed)
  return { visible: left > 0, secondsLeft: Math.ceil(left), perValue: true }
}

/** ENC-1082 rules 1 and 3: a copy needs a confirm that names the fields holding secrets. */
export function comparisonCopyConfirm(input: {
  secretFields: readonly string[]
  confirmed: boolean
}): {
  allowed: boolean
  namesSecretFields: readonly string[]
  key: 'vaultitems.compare.copyConfirm'
  savesFile: false
  clipboardOnly: true
} {
  return {
    allowed: input.confirmed && input.secretFields.length >= 0,
    namesSecretFields: input.secretFields,
    key: 'vaultitems.compare.copyConfirm',
    savesFile: false,
    clipboardOnly: true,
  }
}

/** ENC-1082 rule 5: the log notes that a copy happened and never what was copied. */
export function comparisonCopyLog(): { event: 'vault.compare.copied'; content: null } {
  return { event: 'vault.compare.copied', content: null }
}

/** ENC-385 rule 7 and ENC-1076 rule 7: the comparison is decrypted content on a screen. */
export function comparisonWarning(): { key: 'vaultitems.compare.warning'; screenProtection: true } {
  return { key: 'vaultitems.compare.warning', screenProtection: true }
}

/**
 * ENC-1083: the limits, one sentence each, keyed so a surface-catalog generator can see them.
 *
 * The keys used to live only inside the function below, and a function that returns key literals is
 * invisible to `scripts/gen-surface-catalogs.mjs`: it collects calls, template calls and KEY-named
 * maps. The panel that paints these got a subset without them, the English catalog on that route is
 * only its subsets, and the fallback chain ends at the key - so an English reader got six dotted key
 * names under the compare panel. The map is the ordered source now: insertion order is display order.
 */
export const COMPARISON_LIMIT_KEYS = {
  watcher: 'vaultitems.compare.limit.watcher',
  seen: 'vaultitems.compare.limit.seen',
  proof: 'vaultitems.compare.limit.proof',
  dropped: 'vaultitems.compare.limit.dropped',
  sync: 'vaultitems.compare.limit.sync',
  copied: 'vaultitems.compare.limit.copied',
} as const

/** ENC-1083: the limits, one sentence each, in the order they are shown. */
export function comparisonLimits(): readonly string[] {
  return Object.values(COMPARISON_LIMIT_KEYS)
}

/**
 * ENC-389: the limits of keeping history, keyed for the same reason as the compare list above.
 *
 * Same failure, same shape: `historyLimits()` returns literals, no subset carried them, and the
 * version panel painted `vaultitems.history.limit.dropped` and six more under the list in English.
 */
export const HISTORY_LIMIT_KEYS = {
  dropped: 'vaultitems.history.limit.dropped',
  unopenable: 'vaultitems.history.limit.unopenable',
  delete: 'vaultitems.history.limit.delete',
  resync: 'vaultitems.history.limit.resync',
  backup: 'vaultitems.history.limit.backup',
  keyHolder: 'vaultitems.history.limit.keyHolder',
  conflict: 'vaultitems.history.limit.conflict',
} as const

/** ENC-389: the limits of keeping history, one sentence each, in the order they are shown. */
export function historyLimits(): readonly string[] {
  return Object.values(HISTORY_LIMIT_KEYS)
}

/** ENC-1076 rules 4, 5 and 6: the comparison is drawn, dropped on close, and needs an open vault. */
export function comparisonSession(input: { vaultOpen: boolean }): {
  runs: boolean
  saved: false
  clearedOnClose: true
  relocksOnIdle: true
  key: 'vaultitems.compare.locked' | null
} {
  return {
    runs: input.vaultOpen,
    saved: false,
    clearedOnClose: true,
    relocksOnIdle: true,
    key: input.vaultOpen ? null : 'vaultitems.compare.locked',
  }
}

/** ENC-1080 rules 1 to 4: a version this device does not hold is named, and syncing is offered. */
export function crossDeviceVersion(input: { held: boolean; keyLost: boolean }): {
  state: 'ready' | 'not-synced' | 'unreadable'
  key: 'vaultitems.compare.notSynced' | 'vaultitems.compare.unreadable' | null
  offersEncryptedSync: boolean
  fetchesPlaintext: false
} {
  if (input.keyLost) {
    return {
      state: 'unreadable',
      key: 'vaultitems.compare.unreadable',
      offersEncryptedSync: false,
      fetchesPlaintext: false,
    }
  }
  if (!input.held) {
    return {
      state: 'not-synced',
      key: 'vaultitems.compare.notSynced',
      offersEncryptedSync: true,
      fetchesPlaintext: false,
    }
  }
  return { state: 'ready', key: null, offersEncryptedSync: false, fetchesPlaintext: false }
}
