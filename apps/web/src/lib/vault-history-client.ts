/**
 * The browser's side of the vault history routes (spec 27.39 ENC-380 to ENC-389, ENC-1076 to
 * ENC-1083). One place that talks to `/api/vault/history`, so the panel, the studio and the unlock
 * mirror cannot each invent their own request, their own refusal shape or their own idea of what a
 * failure looks like.
 *
 * ## Why every call answers null instead of throwing
 *
 * The vault is local-first: it unlocks, saves and opens with no network at all. A history read that
 * threw would take a screen down with it the moment the server was unreachable, so a failed call
 * answers `null` and the caller decides what to show. `null` means "the server did not answer",
 * which is not the same as "this item has no versions", and the studio draws those two differently:
 * the device-local list for the first, an empty list for the second.
 *
 * ## What never leaves here
 *
 * A version is sealed before it reaches this file: what is sent is ciphertext, a nonce and a wrapped
 * content key. Nothing here reads a body, and `readVaultHistoryBody` is the only call that brings one
 * back, for a device that already holds the key to open it.
 */
import {
  PINNED_VERSIONS_LIMIT,
  type PinRefusal,
  type SealedVersion,
  type VersionLimitRefusal,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import { outageKindFor } from './vault-outage'
import type { OutageKind } from '@learning-hub/core/private-vault/errors'
import { apiGet, apiSend } from '@/lib/transport'
import type { VaultHistoryMirror, MirroredItemHistory } from '@/lib/private-vault-controller'

/** One row of the list: the four fields a version list may show (ENC-384 rule 1). */
interface VaultHistoryEntry {
  version: number
  author: string | null
  savedAt: number
  sizeBand: 'tiny' | 'small' | 'medium' | 'large'
  pinned: boolean
}

/** What `GET /api/vault/history` answers for one item. */
export interface VaultHistoryView {
  itemId: string
  count: number
  pinned: number
  limit: number
  limitStored: boolean
  limitRefusal: VersionLimitRefusal | null
  limitKey: 'vaultitems.history.limit' | 'vaultitems.history.limitRange'
  limitParams: { min: number; max: number }
  page: number
  pages: number
  pageSize: number
  entries: VaultHistoryEntry[]
  carriesContent: false
}

/** What one sync wrote, kept and refused. */
interface VaultHistorySyncResult {
  itemId: string
  imported: number[]
  skipped: number[]
  pinned: number[]
  pinRefused: number[]
  dropped: number[]
  overLimit: boolean
  count: number
  limit: number
  limitRefusal: VersionLimitRefusal | null
}

/** What a pin attempt answered, in the shape the panel switches on. */
export interface VaultHistoryPinResult {
  version: number
  pinned: boolean
  refusal: PinRefusal | null
  key: 'vaultitems.history.pinned' | 'vaultitems.history.pinLimit' | 'vaultitems.history.unopenable'
  params: { max: number }
  pinnedCount: number
}

/** What the count route answered: the number in force and why it is not the one asked for. */
export interface VaultHistoryLimitResult {
  limit: number
  clamped: boolean
  defaulted: boolean
  refusal: VersionLimitRefusal | null
  key: 'vaultitems.history.limit' | 'vaultitems.history.limitRange'
  params: { min: number; max: number }
}

/** One version as a device hands it over: sealed, with the metadata the list may show. */
interface SealedVersionUpload {
  version: number
  savedAt: number
  author: string | null
  authorUnverified?: boolean
  pinned?: boolean
  restoredFrom?: number | null
  fingerprint: string
  bytes: number
  iv: string
  ciphertext: string
  wrappedKeyIv: string
  wrappedKey: string
}

/** A call that answered nothing. Every read below reports it as null rather than as an empty list. */
async function soft<T>(call: () => Promise<T>): Promise<T | null> {
  try {
    return await call()
  } catch {
    return null
  }
}

/** One item's version list, or the case that stopped it answering (ENC-433). */
export type VaultHistoryOutcome = { view: VaultHistoryView } | { outage: OutageKind }

/**
 * The same read, keeping the difference `readVaultHistory` throws away.
 *
 * A screen that shows the device copy has to say why it is showing it, and "the server did not
 * answer" is three different things to the person reading it: no connection, the service is down, or
 * the server refused. This answers which, so the caller can paint the sentence written for it.
 */
export async function readVaultHistoryOutcome(input: {
  vaultId: string
  itemId: string
  page?: number
}): Promise<VaultHistoryOutcome> {
  try {
    return {
      view: await apiGet<VaultHistoryView>('/api/vault/history', {
        vaultId: input.vaultId,
        itemId: input.itemId,
        page: input.page,
      }),
    }
  } catch (error) {
    return { outage: outageKindFor(error) }
  }
}

/** One item's version list, or null when the server did not answer. */
export function readVaultHistory(input: {
  vaultId: string
  itemId: string
  page?: number
}): Promise<VaultHistoryView | null> {
  return soft(() =>
    apiGet<VaultHistoryView>('/api/vault/history', {
      vaultId: input.vaultId,
      itemId: input.itemId,
      page: input.page,
    }),
  )
}

/**
 * The list as the panel takes it: `VersionRecord[]`, newest first, with the version in force marked.
 *
 * The newest version is the version in force, because a save writes the new body as the next number
 * and the body it replaced becomes a kept revision. Marking it here is what keeps the panel from
 * offering a pin control on the body the item already holds (ENC-381 rule 5), and it is the one place
 * that decision is made for a server-backed list.
 */
export function toVersionRecords(view: VaultHistoryView): VersionRecord[] {
  const newest = view.entries.reduce((top, entry) => (entry.version > top ? entry.version : top), 0)
  return view.entries.map((entry) => ({
    itemId: view.itemId,
    version: entry.version,
    savedAt: entry.savedAt,
    author: entry.author,
    authorUnverified: false,
    pinned: entry.pinned,
    inForce: entry.version === newest,
    restoredFrom: null,
    fingerprint: '',
    bytes: 0,
  }))
}

/** One sealed version, for a device that has the key to open it (ENC-388 rule 3). */
export function readVaultHistoryBody(input: {
  vaultId: string
  itemId: string
  version: number
}): Promise<{ version: number; savedAt: number; bytes: number; sealed: SealedVersion } | null> {
  return soft(() =>
    apiGet<{ version: number; savedAt: number; bytes: number; sealed: SealedVersion }>(
      '/api/vault/history/body',
      { vaultId: input.vaultId, itemId: input.itemId, version: input.version },
    ),
  )
}

/** Write the versions an item does not hold yet, and let the server apply the count. */
export function syncVaultHistory(input: {
  vaultId: string
  itemId: string
  versions: SealedVersionUpload[]
}): Promise<VaultHistorySyncResult | null> {
  return soft(() =>
    apiSend<VaultHistorySyncResult>('/api/vault/history/sync', 'POST', {
      vaultId: input.vaultId,
      itemId: input.itemId,
      versions: input.versions,
    }),
  )
}

/** Pin or unpin one version. A refused pin comes back with its sentence and the number it names. */
export function pinVaultHistoryVersion(input: {
  vaultId: string
  itemId: string
  version: number
  pinned: boolean
}): Promise<VaultHistoryPinResult | null> {
  return soft(() =>
    apiSend<VaultHistoryPinResult>('/api/vault/history/pin', 'POST', {
      vaultId: input.vaultId,
      itemId: input.itemId,
      version: input.version,
      pinned: input.pinned,
    }),
  )
}

/** The count this person asks an item to keep; the answer is the count in force. */
export function setVaultHistoryLimit(limit: number): Promise<VaultHistoryLimitResult | null> {
  return soft(() => apiSend<VaultHistoryLimitResult>('/api/vault/history/limit', 'POST', { limit }))
}

/** Every version of one item, deleted with the item. Answers how many went, or null. */
export function deleteVaultHistory(input: {
  vaultId: string
  itemId: string
}): Promise<number | null> {
  return soft(async () => {
    const result = await apiSend<{ deleted: number }>('/api/vault/history/delete', 'POST', {
      vaultId: input.vaultId,
      itemId: input.itemId,
    })
    return result.deleted
  })
}

/** The pin limit the refusal sentence prints, for a surface that needs the number before it asks. */
export const VAULT_HISTORY_PIN_LIMIT = PINNED_VERSIONS_LIMIT

/**
 * The unlock mirror: a device hands over the history it already had, once, so a person who saved
 * versions on this device before the server kept any does not lose them.
 *
 * It runs inside the controller's unlock, through the `historyMirror` dependency the shell injects,
 * because the controller is the only thing holding the key and this file is the only thing that may
 * reach the network. It answers `true` only when the sync route accepted the batch, so a device that
 * was offline at unlock tries again at the next one instead of marking the history as uploaded.
 */
export function vaultHistoryMirror(): VaultHistoryMirror {
  return {
    async upload(batch: MirroredItemHistory): Promise<boolean> {
      const result = await syncVaultHistory({
        vaultId: batch.vaultId,
        itemId: batch.itemId,
        versions: batch.versions.map((version) => ({
          version: version.version,
          savedAt: version.savedAt,
          author: version.author,
          authorUnverified: version.authorUnverified,
          pinned: version.pinned,
          restoredFrom: version.restoredFrom,
          fingerprint: version.fingerprint,
          bytes: version.bytes,
          iv: version.sealed.iv,
          ciphertext: version.sealed.ciphertext,
          wrappedKeyIv: version.sealed.wrappedKey.iv,
          wrappedKey: version.sealed.wrappedKey.wrapped,
        })),
      })
      return result !== null
    },
  }
}
