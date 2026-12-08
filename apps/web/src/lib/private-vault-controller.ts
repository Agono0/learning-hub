/**
 * Private vault controller (spec 27, ENC-1044 to ENC-1058). The browser half of
 * `@learning-hub/core` private-vault: it persists one vault on this device, gates
 * unlock tries, seals and opens items, and locks again on idle or on demand.
 *
 * No React here so the rules are testable in node. Storage, the wall clock, the
 * monotonic clock and the boot id are injected. The wall clock is used only for the
 * "last wrong try" notice; every wait uses the monotonic clock so setting the clock
 * forward cannot skip it.
 *
 * Stored on the device: the wrapped vault key, sealed items (title and body sealed
 * together), the attempt counter and the lock settings. Never stored: the passphrase
 * or the raw key. The key lives in memory only, as a non extractable CryptoKey.
 *
 * Limits, stated on the screen as well: this guards data at rest on this device. It
 * does not hide how many items exist or when they changed, it cannot stop a guess
 * against a COPY of the stored vault (the slow key derivation is the only guard there),
 * and it cannot protect against malware on the device while the vault is open.
 */
import { outageKindFor } from './vault-outage'
import type { OutageKind } from '@learning-hub/core/private-vault/errors'
import { ACCESS_LOG_KEY } from '@learning-hub/core/private-vault/clipboard'
import {
  DEFAULT_RELOCK,
  normalizeRelock,
  relockReason,
  type RelockSettings,
} from '@learning-hub/core/private-vault/relock'
import {
  WATERMARK_DEFAULT_ENABLED,
  WATERMARK_DEFAULT_HANDLE,
  normalizeWatermarkHandle,
} from '@learning-hub/core/private-vault/watermark'
import {
  appendAccessRow,
  readAccessLog,
  type AccessAction,
  type AccessRow,
} from '@learning-hub/core/private-vault/access-log'
import {
  VaultCryptoError,
  type SealedItem,
  type WrappedVaultKey,
} from '@learning-hub/core/private-vault/vault-key'
import {
  gateAttempt,
  initialAttemptState,
  recordSuccess,
  recordWrong,
} from '@learning-hub/core/private-vault/unlock-attempts'
import type { LockReason } from '@learning-hub/core/private-vault/relock'
import {
  lockReasonFor,
  sharedSettings,
  type SharedSettings,
} from '@learning-hub/core/private-vault/shared-device'
import {
  MAX_VERSIONS_PER_ITEM,
  contentFingerprint,
  newFingerprintKey,
  sealVersion,
  unwrapFingerprintKey,
  wrapFingerprintKey,
  type SealedVersion,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import type { AttemptState } from '@learning-hub/core/private-vault/unlock-attempts'
import {
  createVaultKey,
  openItem,
  rewrapVaultKey,
  sealItem,
  unlockVaultKey,
  unlockVaultKeyWithRecovery,
} from '@learning-hub/core/private-vault/vault-key'
import {
  FIRST_EPOCH,
  readableAtEpoch,
  type EpochReadDecision,
} from '@learning-hub/core/private-vault/vault-epoch'
import {
  deleteOnClose,
  sweepOnUnlock,
  validateExpiry,
  type Expiry,
} from '@learning-hub/core/vault-items/lifecycle'
import { validateItem } from '@learning-hub/core/vault-items/item-validation'

export const VAULT_STORAGE_KEY = 'lh.private-vault.v1'
/** Shortest accepted passphrase (our proposal; the derivation cost does the rest). */
export const MIN_PASSPHRASE_LENGTH = 10
export const MAX_TITLE_LENGTH = 120
export const MAX_BODY_LENGTH = 20_000
export const MAX_ITEMS = 500

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

interface StoredItem {
  sealed: SealedItem
  updatedAt: number
  /**
   * Who last wrote what the item holds now, as the shell named them. Absent on items written before
   * the store recorded an actor. The version in force reads this, because it is the current body
   * rather than a kept revision and has no revision row of its own.
   */
  author?: string | null
  /**
   * The workspace vault epoch this item was sealed under (ENC-294). Absent on items written before the
   * column existed, which read as the first epoch: the model already states that content a person
   * could already read stays readable to them.
   */
  epoch?: number
  /** The revisions this item replaced, oldest first. Capped at `MAX_VERSIONS_PER_ITEM`. */
  history?: StoredRevision[]
  /**
   * The item's `updatedAt` when its history was last mirrored to the server, or absent when it never
   * was. A mirror runs once per change: an item whose stamp still matches what the item holds has
   * nothing the server is missing, and re-sealing two hundred versions at every unlock to discover
   * that would make unlocking slow for nothing.
   */
  historyMirroredAt?: number
  /**
   * The highest version number the server was told about, so a later mirror sends only what is new.
   * Absent on an item whose history was never mirrored, which is the one-time upload.
   */
  historySyncedVersion?: number
}

/**
 * One earlier sealed revision of an item, kept on this device beside the item it belongs to.
 *
 * Why here and not on the server: the vault key never leaves the device, so a server that held
 * revisions would hold ciphertext it can never open and a wrapped key it could never rewrap. The
 * history is as local as the item is.
 */
interface StoredRevision {
  sealed: SealedItem
  savedAt: number
  pinned: boolean
  /**
   * The number this revision keeps for good. Absent on revisions written before numbers were stored,
   * which read as their position in the list. A number is never handed to a different revision: the
   * version in force takes one above the highest revision it replaced, so pruning the oldest
   * revision leaves every remaining number where it was.
   */
  version?: number
  /**
   * Who saved it, as the shell named them at the time. Absent on rows written before the store
   * recorded an actor, which is honest: nothing on this device can name the person who wrote them.
   */
  author?: string | null
}

/**
 * One version as the mirror hands it to the server: sealed under its own content key, that key
 * wrapped by the vault key, plus the metadata a version list may show (ENC-380 rules 1 and 2).
 *
 * The controller builds these and nothing else leaves it: the key never travels, so a batch is
 * ciphertext and counts. `fingerprint` is the keyed hash of the plaintext, computed before sealing,
 * which is how the store recognises identical content without ever seeing it (ENC-380 rule 4).
 */
interface MirroredVersion {
  version: number
  savedAt: number
  author: string | null
  authorUnverified: boolean
  pinned: boolean
  restoredFrom: number | null
  fingerprint: string
  bytes: number
  sealed: SealedVersion
}

/** One item's versions, as they are handed over in a single sync. */
export interface MirroredItemHistory {
  vaultId: string
  itemId: string
  versions: MirroredVersion[]
}

/**
 * Where a device's history goes (spec 27.39, ENC-388). The controller calls it; the shell implements
 * it over `/api/vault/history/sync`, because the controller holds the key and must not reach a
 * network, and the transport must not hold a key.
 *
 * `upload` answers whether the server took the batch. A false answer leaves the item unstamped, so
 * the next unlock tries again instead of the history being lost to one failed request.
 */
export interface VaultHistoryMirror {
  upload(batch: MirroredItemHistory): Promise<boolean>
  /** The item is gone, so its versions go with it (ENC-380 rule 6). Best effort, never awaited. */
  remove?(vaultId: string, itemId: string): Promise<void>
}

/**
 * The number a revision keeps, or its position for a revision written before numbers were stored.
 *
 * Position was the original scheme, and it is the reason numbers moved: a revision's identity was
 * whatever slot it occupied, so a save that pushed the oldest one out of the cap renumbered every
 * revision above it, and the numbers already sent to the server came to mean different bodies.
 */
function revisionNumber(revision: StoredRevision, index: number): number {
  return revision.version ?? index + 1
}

/** The number of the version in force: one above the highest revision it replaced. */
function inForceNumber(item: StoredItem): number {
  const kept = item.history ?? []
  return (
    kept.reduce((top, revision, index) => Math.max(top, revisionNumber(revision, index)), 0) + 1
  )
}

/** How many items one unlock mirrors, so a vault with a long history still opens at once. */
export const MAX_HISTORY_MIRROR_ITEMS = 25

/** The stored size of a seal: the ciphertext is base64, so its byte count is the decoded length. */
function sealedBytes(sealed: SealedItem): number {
  const b64 = sealed.ciphertext.replace(/=+$/, '')
  return Math.floor((b64.length * 3) / 4)
}

/**
 * A short, stable label for a revision. It identifies which blob a row is; it is not a hash of the
 * plaintext and the panel never presents it as one.
 */
function sealedFingerprint(sealed: SealedItem): string {
  return `${sealed.v}-${sealed.iv.slice(0, 12)}`
}

interface StoredVault {
  v: 1
  vaultId: string
  wrapped: WrappedVaultKey
  /** The same data key wrapped by the recovery key (ENC-060). Absent on vaults made before it. */
  recoveryWrapped?: WrappedVaultKey
  /** Set when the person ticked "I saved this key" on the one-shot display. */
  recoveryConfirmed?: boolean
  items: Record<string, StoredItem>
  attempts: AttemptState
  relock: RelockSettings
  wipeEnabled: boolean
  watermarkEnabled?: boolean
  watermarkHandle?: string
  /**
   * The epoch this device's wrap is at, as the server last answered. Undefined means this device has
   * never reported, so its wrap reads as the first epoch.
   */
  vaultEpoch?: number
  /**
   * The key that fingerprints plaintext for this vault (ENC-380 rule 4), wrapped by the vault key.
   * It exists so two versions with the same content are recognised without storing the second, and
   * it is per vault so the same content in two vaults does not fingerprint the same. Absent until
   * the first mirror, because a device that never mirrors never needs it.
   */
  fingerprintKey?: { iv: string; wrapped: string }
}

export interface VaultItem {
  id: string
  title: string
  body: string
  updatedAt: number
  /**
   * When the item deletes itself (ENC-075): at a time, checked at the next unlock, or after it has
   * been opened and closed once. Null or absent means it never expires. It travels inside the sealed
   * item, so the server never sees it.
   */
  expiry?: Expiry | null
}

export type VaultStatus = 'none' | 'locked' | 'unlocked'

export type CreateResult =
  | { ok: true; recoveryDisplay: string }
  | { ok: false; error: 'passphrase_short' | 'passphrase_mismatch' | 'exists' }

export type UnlockResult =
  | { ok: true; notice: { wrongCount: number; lastWrongWallMs: number } | null }
  | { ok: false; error: 'wait'; waitMs: number }
  | { ok: false; error: 'wrong'; waitMs: number; wiped: boolean }
  | { ok: false; error: 'no_vault' | 'unreadable' | 'no_recovery' }

export type ItemResult =
  | { ok: true; item: VaultItem }
  | {
      ok: false
      error:
        | 'locked'
        | 'title_empty'
        | 'too_long'
        | 'too_many'
        | 'not_found'
        | 'expiry_in_past'
        | 'expiry_bad_date'
    }

/**
 * What the controller tells the server when the vault unlocks (ENC-294). It answers the epoch in force
 * so this device can say which epoch its wrap sits at, and null when the server could not be reached.
 */
export interface WorkspaceEpochReporter {
  /** A stable id for this install, so the owner's screen can name the device that has not come back. */
  readonly deviceId: string
  report(wrapped: WrappedVaultKey): Promise<number | null>
}

export interface ControllerDeps {
  storage: StorageLike
  /** Wall clock, ms. Used for the notice and item times only. */
  now: () => number
  /** Monotonic clock, ms (performance.now style). */
  mono: () => number
  bootId: string
  newId: () => string
  /** Test hook: lower PBKDF2 cost. Production leaves this unset. */
  iterations?: number
  /**
   * The workspace vault epoch (ENC-294). Left out, this controller keeps the epoch it was given and
   * reports nothing, which is what a build with no workspace signed in does.
   */
  epoch?: WorkspaceEpochReporter
  /**
   * Where a device hands over the history it already had (spec 27.39, ENC-388). Left out, this
   * controller keeps every version on the device and mirrors nothing, which is what a build with no
   * server, or a test, gets. The shell injects one that posts to `/api/vault/history/sync`.
   */
  historyMirror?: VaultHistoryMirror
}

/** The shared-device rules, resolved once: every field of them is fixed for a shared session. */
const SHARED_SESSION: SharedSettings = sharedSettings({ chosen: true })

export class PrivateVaultController {
  private key: CryptoKey | null = null
  private lastInputMono = 0
  private backgroundSinceMono: number | null = null
  private pickerOpenSinceMono: number | null = null
  private listeners = new Set<() => void>()
  /** The key's vault id and the notice are kept for the screen. */
  lastLockReason: LockReason | null = null
  /** True while the tab is a guest or kiosk session, which is a shared device (spec 27.14). */
  private sharedSession = false

  constructor(private deps: ControllerDeps) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  private emit() {
    for (const fn of this.listeners) fn()
  }

  private read(): StoredVault | null {
    const raw = this.deps.storage.getItem(VAULT_STORAGE_KEY)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as StoredVault
      if (parsed?.v !== 1 || !parsed.wrapped || !parsed.items) return null
      // A row written before the sealed format carried a version has no `v` at all. It was never
      // padded, so it is version 1. Filling it here, at the one place storage becomes a SealedItem,
      // keeps the crypto from having to guess and keeps every such row opening after the upgrade.
      const items: Record<string, StoredItem> = {}
      for (const [id, stored] of Object.entries(parsed.items)) {
        items[id] = { ...stored, sealed: { ...stored.sealed, v: stored.sealed.v ?? 1 } }
      }
      return { ...parsed, items, relock: normalizeRelock(parsed.relock) }
    } catch {
      return null
    }
  }
  private write(v: StoredVault) {
    this.deps.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(v))
  }

  status(): VaultStatus {
    if (this.key) return 'unlocked'
    return this.read() ? 'locked' : 'none'
  }

  /**
   * The stored envelope, byte for byte, so the person can keep a copy of it (#2383). Nothing is
   * decrypted: this is the same sealed value that sits on the device, and the file is useless
   * without the passphrase. Null when there is no vault here.
   */
  exportEnvelope(): string | null {
    return this.deps.storage.getItem(VAULT_STORAGE_KEY)
  }

  /** True when a stored value exists but cannot be read (corrupt), so the screen can say so. */
  isUnreadable(): boolean {
    const raw = this.deps.storage.getItem(VAULT_STORAGE_KEY)
    return raw !== null && this.read() === null
  }

  settings(): {
    relock: RelockSettings
    wipeEnabled: boolean
    watermarkEnabled: boolean
    watermarkHandle: string
  } {
    const v = this.read()
    return {
      relock: v?.relock ?? DEFAULT_RELOCK,
      wipeEnabled: v?.wipeEnabled ?? false,
      watermarkEnabled: v?.watermarkEnabled ?? WATERMARK_DEFAULT_ENABLED,
      watermarkHandle: v?.watermarkHandle ?? WATERMARK_DEFAULT_HANDLE,
    }
  }

  /** Ms still to wait before the next try, for the countdown. */
  waitMs(): number {
    const v = this.read()
    if (!v) return 0
    const g = gateAttempt(v.attempts, { mono: this.deps.mono(), bootId: this.deps.bootId })
    return g.allowed ? 0 : g.waitMs
  }

  async create(passphrase: string, confirm: string): Promise<CreateResult> {
    if (this.read()) return { ok: false, error: 'exists' }
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'passphrase_short' }
    if (passphrase !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    const vaultId = this.deps.newId()
    const { wrapped, recoveryWrapped, recoveryDisplay, key } = await createVaultKey(
      passphrase,
      vaultId,
      { iterations: this.deps.iterations },
    )
    this.write({
      v: 1,
      vaultId,
      wrapped,
      recoveryWrapped,
      recoveryConfirmed: false,
      items: {},
      attempts: initialAttemptState(this.deps.bootId),
      relock: DEFAULT_RELOCK,
      wipeEnabled: false,
    })
    this.key = key
    this.touch()
    this.emit()
    await this.reportEpoch()
    return { ok: true, recoveryDisplay }
  }

  /**
   * Record that the person confirmed they saved the recovery key (ENC-060 rule 5). Kept on the
   * vault record rather than in a settings row, because this vault lives on the device.
   */
  confirmRecovery(): boolean {
    const v = this.read()
    if (!v || !v.recoveryWrapped) return false
    this.write({ ...v, recoveryConfirmed: true })
    this.emit()
    return true
  }

  /** True when this vault has a recovery slot, so a screen only offers it when it exists. */
  hasRecovery(): boolean {
    return Boolean(this.read()?.recoveryWrapped)
  }

  /** True when the recovery key was shown and confirmed, so the screen can remind once. */
  recoveryConfirmed(): boolean {
    return this.read()?.recoveryConfirmed === true
  }

  /**
   * Open the vault with the recovery key (ENC-060). It runs the same attempt gate and the same
   * failure accounting as the passphrase path: a recovery key is another way in, not a way around
   * the wait or the wipe-on-repeated-failure choice the person made beforehand.
   */
  async unlockWithRecovery(recoveryInput: string): Promise<UnlockResult> {
    if (this.isUnreadable()) return { ok: false, error: 'unreadable' }
    const v = this.read()
    if (!v) return { ok: false, error: 'no_vault' }
    if (!v.recoveryWrapped) return { ok: false, error: 'no_recovery' }
    const now = { mono: this.deps.mono(), bootId: this.deps.bootId }
    const gate = gateAttempt(v.attempts, now)
    if (!gate.allowed) return { ok: false, error: 'wait', waitMs: gate.waitMs }
    try {
      this.key = await unlockVaultKeyWithRecovery(v.recoveryWrapped, recoveryInput)
    } catch (e) {
      if (!(e instanceof VaultCryptoError) || e.code === 'bad_params') {
        return { ok: false, error: 'unreadable' }
      }
      const wrong = recordWrong(
        v.attempts,
        { mono: this.deps.mono(), bootId: this.deps.bootId },
        this.deps.now(),
        { wipeEnabled: v.wipeEnabled },
      )
      this.log('unlock_failed')
      if (wrong.wipe) {
        this.deps.storage.removeItem(VAULT_STORAGE_KEY)
        this.key = null
        this.emit()
        return { ok: false, error: 'wrong', waitMs: 0, wiped: true }
      }
      this.write({ ...v, attempts: wrong.state })
      this.emit()
      return { ok: false, error: 'wrong', waitMs: wrong.waitMs, wiped: false }
    }
    const ok = recordSuccess(v.attempts, now)
    this.write({ ...v, attempts: ok.state })
    this.log('unlock')
    this.lastLockReason = null
    this.touch()
    this.emit()
    await this.reportEpoch()
    await this.sweepExpired()
    // The one-time upload of the history this device already had, and the catch-up for anything
    // saved while the server was unreachable. After the sweep, so an item that expired at this
    // unlock is never uploaded, and never fatal: a vault that will not open because a network call
    // failed would be a worse trade than a history that syncs at the next unlock.
    await this.mirrorPendingHistory()
    return { ok: true, notice: ok.notice }
  }

  async unlock(passphrase: string): Promise<UnlockResult> {
    if (this.isUnreadable()) return { ok: false, error: 'unreadable' }
    const v = this.read()
    if (!v) return { ok: false, error: 'no_vault' }
    const now = { mono: this.deps.mono(), bootId: this.deps.bootId }
    // The gate runs before any key derivation, so a try during the wait does no work.
    const gate = gateAttempt(v.attempts, now)
    if (!gate.allowed) return { ok: false, error: 'wait', waitMs: gate.waitMs }
    try {
      this.key = await unlockVaultKey(v.wrapped, passphrase)
    } catch (e) {
      if (!(e instanceof VaultCryptoError) || e.code === 'bad_params') {
        return { ok: false, error: 'unreadable' }
      }
      // Measure the clock again after the slow derivation so its time counts toward the wait.
      const wrong = recordWrong(
        v.attempts,
        { mono: this.deps.mono(), bootId: this.deps.bootId },
        this.deps.now(),
        { wipeEnabled: v.wipeEnabled },
      )
      this.log('unlock_failed')
      if (wrong.wipe) {
        // The option the person chose beforehand: erase the local copy.
        this.deps.storage.removeItem(VAULT_STORAGE_KEY)
        this.key = null
        this.emit()
        return { ok: false, error: 'wrong', waitMs: 0, wiped: true }
      }
      this.write({ ...v, attempts: wrong.state })
      this.emit()
      return { ok: false, error: 'wrong', waitMs: wrong.waitMs, wiped: false }
    }
    const ok = recordSuccess(v.attempts, now)
    this.write({ ...v, attempts: ok.state })
    this.log('unlock')
    this.lastLockReason = null
    this.touch()
    this.emit()
    await this.reportEpoch()
    await this.sweepExpired()
    // The one-time upload of the history this device already had, and the catch-up for anything
    // saved while the server was unreachable. After the sweep, so an item that expired at this
    // unlock is never uploaded, and never fatal: a vault that will not open because a network call
    // failed would be a worse trade than a history that syncs at the next unlock.
    await this.mirrorPendingHistory()
    return { ok: true, notice: ok.notice }
  }

  /**
   * Tell the server this device's wrap, at the epoch in force (ENC-294). The bytes are the wrapped key
   * this device already stores; the server cannot open them. A device that cannot reach the server
   * still unlocks, and its stored epoch stays where it was, so a read of newer content is refused
   * rather than granted on a stale wrap.
   */
  private async reportEpoch(): Promise<void> {
    const reporter = this.deps.epoch
    if (!reporter) return
    const held = this.read()
    if (!held?.wrapped) return
    try {
      const epoch = await reporter.report(held.wrapped)
      if (typeof epoch !== 'number' || !Number.isFinite(epoch) || epoch < FIRST_EPOCH) return
      const current = this.read()
      if (!current?.wrapped) return
      this.write({ ...current, vaultEpoch: Math.trunc(epoch) })
    } catch {
      // Nothing to do: the local epoch stays as it was, and the screen shows this device behind.
    }
  }

  /** The epoch this device's wrap sits at. Undefined until the device has reported once. */
  epoch(): number | undefined {
    return this.read()?.vaultEpoch
  }

  /**
   * How many stored items this device's wrap cannot open, because they were written under a newer
   * epoch. Always zero today, for the reason at `reveal`: an item is stamped from this device's own
   * epoch, so it is never newer than the wrap.
   */
  epochBlockedCount(): number {
    const v = this.read()
    if (!v) return 0
    const wrapEpoch = v.vaultEpoch ?? FIRST_EPOCH
    return Object.values(v.items).filter(
      (item) => !readableAtEpoch(wrapEpoch, item.epoch ?? FIRST_EPOCH).allowed,
    ).length
  }

  lock(reason: LockReason = 'manual') {
    if (!this.key) return
    // Locking closes whatever was open: a read-once item opened in this session goes now, while the
    // key can still delete it (ENC-075).
    for (const id of [...this.opened.keys()]) this.closeItem(id)
    this.log('lock')
    this.key = null
    this.lastLockReason = reason
    this.emit()
  }

  /** Call on any input in the app so the idle timer restarts. */
  touch() {
    this.lastInputMono = this.deps.mono()
  }

  setBackground(inBackground: boolean) {
    this.backgroundSinceMono = inBackground ? this.deps.mono() : null
    if (!inBackground) this.touch()
  }

  setPickerOpen(open: boolean) {
    this.pickerOpenSinceMono = open ? this.deps.mono() : null
  }

  /**
   * The tab's session kind (`sessionKind()` in `capture-session.ts`). A guest or kiosk tab is a
   * shared device, and the shared rules replace the stored relock settings rather than adding to
   * them: a hidden tab locks in 30 s and an idle one in five minutes (ENC-880 rule 2, ENC-882
   * rule 2), whatever this device's account settings say.
   */
  setSharedSession(shared: boolean) {
    this.sharedSession = shared
  }

  /** Call on a timer; locks when the policy says so and reports the reason. */
  tick(): LockReason | null {
    if (!this.key) return null
    if (this.sharedSession) return this.tickShared()
    const v = this.read()
    const reason = relockReason({
      settings: v?.relock ?? DEFAULT_RELOCK,
      nowMono: this.deps.mono(),
      lastInputMono: this.lastInputMono,
      backgroundSinceMono: this.backgroundSinceMono,
      pickerOpenSinceMono: this.pickerOpenSinceMono,
    })
    if (reason) this.lock(reason)
    return reason
  }

  /**
   * The shared-device lock times. A picker does not hold the vault open here: on a shared device the
   * person who walked away is the case these rules are written for.
   */
  private tickShared(): LockReason | null {
    const nowMono = this.deps.mono()
    const reason = lockReasonFor(
      {
        idleMs: nowMono - this.lastInputMono,
        hiddenMs: this.backgroundSinceMono === null ? null : nowMono - this.backgroundSinceMono,
      },
      SHARED_SESSION,
    )
    if (reason === 'hidden') {
      this.lock('background')
      return 'background'
    }
    if (reason === 'idle') {
      this.lock('idle')
      return 'idle'
    }
    return null
  }

  /**
   * Opens one item's value (ENC-096, ENC-098). The unlock state is read here, at the call,
   * not by the caller: a reveal that starts before a lock and finishes after it is refused
   * and nothing is returned. The row is written only when the reveal succeeds.
   */
  async reveal(
    id: string,
  ): Promise<
    | { ok: true; item: VaultItem }
    | { ok: false; error: 'locked' | 'not_found' | 'wrap_older_than_content' }
  > {
    const key = this.key
    const v = this.read()
    if (!key || !v) return { ok: false, error: 'locked' }
    const stored = v.items[id]
    if (!stored) return { ok: false, error: 'not_found' }
    // ENC-294: this refuses an item whose epoch is newer than this device's wrap. It cannot fire
    // today: `save` stamps an item from this same device's reported epoch, and items exist only on
    // the device that wrote them, so the wrap is never older than the item. The rule is the one a
    // synced item would need, and removing it is a separate change; read it as the rule, not as a
    // protection that is doing work here.
    const decision: EpochReadDecision = readableAtEpoch(
      v.vaultEpoch ?? FIRST_EPOCH,
      stored.epoch ?? FIRST_EPOCH,
    )
    if (!decision.allowed) return { ok: false, error: decision.code }
    let plain: { title: string; body: string; expiry?: Expiry | null }
    try {
      plain = JSON.parse(await openItem(key, v.vaultId, id, stored.sealed)) as {
        title: string
        body: string
        expiry?: Expiry | null
      }
    } catch {
      return { ok: false, error: 'not_found' }
    }
    // A lock during the await drops the value instead of rendering it.
    if (this.key !== key) return { ok: false, error: 'locked' }
    this.log('reveal', { itemId: id })
    // A read-once item is gone when it is closed, not when it opens, so opening only records it.
    this.opened.set(id, plain.expiry ?? null)
    return {
      ok: true,
      item: {
        id,
        title: plain.title,
        body: plain.body,
        updatedAt: stored.updatedAt,
        expiry: plain.expiry ?? null,
      },
    }
  }

  async list(): Promise<VaultItem[]> {
    const v = this.read()
    if (!this.key || !v) return []
    const out: VaultItem[] = []
    const wrapEpoch = v.vaultEpoch ?? FIRST_EPOCH
    for (const [id, it] of Object.entries(v.items)) {
      if (!readableAtEpoch(wrapEpoch, it.epoch ?? FIRST_EPOCH).allowed) continue
      try {
        const plain = JSON.parse(await openItem(this.key, v.vaultId, id, it.sealed)) as {
          title: string
          body: string
          expiry?: Expiry | null
        }
        out.push({
          id,
          title: plain.title,
          body: plain.body,
          updatedAt: it.updatedAt,
          expiry: plain.expiry ?? null,
        })
      } catch {
        // One damaged item must not hide the rest; it is skipped here and counted by the screen.
      }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt)
  }

  /** Items stored minus items that opened, so the screen can warn about damaged ones. */
  async damagedCount(): Promise<number> {
    const v = this.read()
    if (!v) return 0
    // An item this device's wrap cannot open yet is counted by `epochBlockedCount`, not here: it is
    // whole, it is just newer than this device.
    return Object.keys(v.items).length - this.epochBlockedCount() - (await this.list()).length
  }

  async save(input: {
    id?: string
    title: string
    body: string
    expiry?: Expiry | null
    /** Who saved it, as the shell names them. Null when nothing on this device can name them. */
    author?: string | null
  }): Promise<ItemResult> {
    const v = this.read()
    if (!this.key || !v) return { ok: false, error: 'locked' }
    const title = input.title.trim()
    if (title === '') return { ok: false, error: 'title_empty' }
    if (title.length > MAX_TITLE_LENGTH || input.body.length > MAX_BODY_LENGTH) {
      return { ok: false, error: 'too_long' }
    }
    // The item rules run before encryption, so an invalid item never produces a blob (ENC-034). The
    // errors name the field, never the value.
    const rules = validateItem('note', { title })
    if (!rules.ok) {
      return {
        ok: false,
        error: rules.errors.some((e) => e.code === 'too_long') ? 'too_long' : 'title_empty',
      }
    }
    const expiry = input.expiry ?? null
    if (expiry !== null) {
      // A past date is refused so an item is not deleted the moment it is saved (ENC-075).
      const checked = validateExpiry(expiry, this.deps.now())
      if (!checked.ok) {
        return {
          ok: false,
          error: checked.error === 'in_the_past' ? 'expiry_in_past' : 'expiry_bad_date',
        }
      }
    }
    const id = input.id ?? this.deps.newId()
    if (input.id && !v.items[input.id]) return { ok: false, error: 'not_found' }
    if (!input.id && Object.keys(v.items).length >= MAX_ITEMS) {
      return { ok: false, error: 'too_many' }
    }
    const sealed = await sealItem(
      this.key,
      v.vaultId,
      id,
      JSON.stringify({ title, body: input.body, expiry }),
    )
    const updatedAt = this.deps.now()
    const previous = v.items[id]
    // The blob this save replaces becomes a revision. The list is capped at the count a workspace
    // may keep (`MAX_VERSIONS_PER_ITEM`), and a pinned revision is kept past the cap, because the
    // pin is the person saying this one is worth more than the count.
    const kept = previous
      ? [
          ...(previous.history ?? []),
          {
            sealed: previous.sealed,
            savedAt: previous.updatedAt,
            pinned: false,
            author: input.author ?? null,
            version: inForceNumber(previous),
          },
        ]
      : []
    const pinnedKept = kept.filter((r) => r.pinned)
    const unpinnedKept = kept.filter((r) => !r.pinned)
    const room = Math.max(0, MAX_VERSIONS_PER_ITEM - 1 - pinnedKept.length)
    const history = [
      ...pinnedKept,
      ...unpinnedKept.slice(Math.max(0, unpinnedKept.length - room)),
    ].sort((a, b) => a.savedAt - b.savedAt)
    this.write({
      ...v,
      items: {
        ...v.items,
        [id]: {
          // The mirror's stamps belong to the item, not to the save: a fresh object here would
          // forget which versions the server already has and re-seal the whole history every unlock.
          ...previous,
          sealed,
          updatedAt,
          epoch: v.vaultEpoch ?? FIRST_EPOCH,
          author: input.author ?? null,
          history,
        },
      },
    })
    this.log(input.id ? 'item_updated' : 'item_created', { itemId: id })
    this.touch()
    this.emit()
    return { ok: true, item: { id, title, body: input.body, updatedAt, expiry } }
  }

  /**
   * Put an earlier revision back in force. The chosen blob becomes the item, and the blob it
   * replaced takes its place in the list, so the history stays a record of what this item has been.
   * Returns the restored body, opened, so the editor can show what came back.
   */
  async restoreVersion(id: string, version: number): Promise<ItemResult> {
    const v = this.read()
    const item = v?.items[id]
    if (!this.key || !v || !item) return { ok: false, error: 'locked' }
    const history = item.history ?? []
    const index = history.findIndex((revision, i) => revisionNumber(revision, i) === version)
    if (index < 0) return { ok: false, error: 'not_found' }
    const chosen = history[index]
    const key = this.key
    let plain: { title: string; body: string; expiry?: Expiry | null }
    try {
      plain = JSON.parse(await openItem(key, v.vaultId, id, chosen.sealed)) as {
        title: string
        body: string
        expiry?: Expiry | null
      }
    } catch {
      return { ok: false, error: 'not_found' }
    }
    // A lock during the await drops the restore instead of writing under a key that is gone.
    if (this.key !== key) return { ok: false, error: 'locked' }
    const updatedAt = this.deps.now()
    const nextHistory = history.map((revision, i) =>
      i === index
        ? {
            sealed: item.sealed,
            savedAt: item.updatedAt,
            pinned: revision.pinned,
            author: revision.author ?? null,
          }
        : revision,
    )
    this.write({
      ...v,
      items: {
        ...v.items,
        [id]: { ...item, sealed: chosen.sealed, updatedAt, history: nextHistory },
      },
    })
    this.log('item_updated', { itemId: id })
    this.touch()
    this.emit()
    return {
      ok: true,
      item: { id, title: plain.title, body: plain.body, updatedAt, expiry: plain.expiry ?? null },
    }
  }

  /** The vault id this device stores, which every history route names. Null when there is no vault. */
  vaultId(): string | null {
    return this.read()?.vaultId ?? null
  }

  /**
   * The key that fingerprints plaintext for this vault (ENC-380 rule 4), created on first use.
   *
   * It is kept wrapped by the vault key, so it is as unreadable as the vault itself, and it is per
   * vault so the same sentence in two vaults does not produce the same fingerprint. A device that
   * cannot unwrap it answers null and mirrors nothing rather than sealing versions whose fingerprint
   * would not match the ones already stored.
   */
  private async fingerprintKey(): Promise<Uint8Array | null> {
    const held = this.read()
    const key = this.key
    if (!held || !key) return null
    if (held.fingerprintKey) {
      try {
        return await unwrapFingerprintKey(key, held.vaultId, held.fingerprintKey)
      } catch {
        return null
      }
    }
    const raw = newFingerprintKey()
    const slot = await wrapFingerprintKey(key, held.vaultId, raw)
    const current = this.read()
    if (!current) return null
    this.write({ ...current, fingerprintKey: slot })
    return raw
  }

  /**
   * The versions of one item the server has not been told about, sealed for it.
   *
   * An incremental mirror sends what is above the last version the server took, plus the version in
   * force, because that one changes without a new number when the item is saved again at the same
   * count. A full mirror re-seals every version, which is what a pin change needs: a pin is a change
   * to a row the server already holds, and the pin rules live there.
   *
   * Null means there was nothing to send, or the vault locked while a body was being opened. It
   * never means "sent an empty batch": an empty batch would stamp the item as mirrored.
   */
  private async mirroredVersions(id: string, full: boolean): Promise<MirroredItemHistory | null> {
    const held = this.read()
    const item = held?.items[id]
    const key = this.key
    if (!held || !item || !key) return null
    const kept = item.history ?? []
    const last = full ? 0 : (item.historySyncedVersion ?? 0)
    const fpKey = await this.fingerprintKey()
    if (!fpKey) return null
    const wanted: Array<{
      version: number
      savedAt: number
      author: string | null
      pinned: boolean
      sealed: SealedItem
    }> = []
    kept.forEach((revision, index) => {
      const version = revisionNumber(revision, index)
      if (version <= last) return
      wanted.push({
        version,
        savedAt: revision.savedAt,
        author: revision.author ?? null,
        pinned: revision.pinned,
        sealed: revision.sealed,
      })
    })
    const inForce = inForceNumber(item)
    if (full || inForce > last)
      wanted.push({
        version: inForce,
        savedAt: item.updatedAt,
        author: item.author ?? null,
        pinned: false,
        sealed: item.sealed,
      })
    if (wanted.length === 0) return null
    const versions: MirroredVersion[] = []
    for (const one of wanted) {
      let plain: string
      try {
        plain = await openItem(key, held.vaultId, id, one.sealed)
      } catch {
        // A revision this key cannot open is not sent: the server would hold a body no device can
        // read, and the list would show a version that never opens. The rest still go.
        continue
      }
      if (this.key !== key) return null
      const sealedForServer = await sealVersion(key, held.vaultId, id, one.version, plain)
      versions.push({
        version: one.version,
        savedAt: one.savedAt,
        author: one.author,
        authorUnverified: false,
        pinned: one.pinned,
        restoredFrom: null,
        fingerprint: contentFingerprint(fpKey, plain),
        bytes: sealedForServer.bytes,
        sealed: sealedForServer.sealed,
      })
    }
    if (versions.length === 0) return null
    return { vaultId: held.vaultId, itemId: id, versions }
  }

  /**
   * Hand one item's new versions to the server, and stamp the item when the server took them.
   *
   * Called at unlock for every item whose history changed since its last mirror, and by the shell
   * after a save, a restore or a pin. Answers true only when the server accepted the batch, so a
   * caller can tell "mirrored" from "still to do" instead of assuming the network worked.
   */
  /**
   * The case the last `syncItemHistory` failed on, or null when it reached the server (ENC-433).
   *
   * The method keeps answering a boolean, because the mirror is best effort and every existing
   * caller treats it that way. What it adds is the reason: a save that never left this device and a
   * save the server refused are different sentences, and a boolean cannot tell them apart.
   */
  lastSyncOutage(): OutageKind | null {
    return this.syncOutage
  }

  private syncOutage: OutageKind | null = null

  async syncItemHistory(id: string, opts: { full?: boolean } = {}): Promise<boolean> {
    const mirror = this.deps.historyMirror
    if (!mirror || !this.key) return false
    const batch = await this.mirroredVersions(id, opts.full === true)
    if (!batch) return false
    let accepted = false
    try {
      accepted = await mirror.upload(batch)
      this.syncOutage = null
    } catch (error) {
      accepted = false
      this.syncOutage = outageKindFor(error)
    }
    if (!accepted) return false
    const held = this.read()
    const item = held?.items[id]
    if (!held || !item) return false
    const highest = batch.versions.reduce((top, one) => Math.max(top, one.version), 0)
    this.write({
      ...held,
      items: {
        ...held.items,
        [id]: {
          ...item,
          historyMirroredAt: item.updatedAt,
          historySyncedVersion: Math.max(item.historySyncedVersion ?? 0, highest),
        },
      },
    })
    return true
  }

  /**
   * Run at unlock: the one-time upload of the history this device already had, and the catch-up for
   * anything saved while the server was unreachable.
   *
   * Bounded at `MAX_HISTORY_MIRROR_ITEMS` items per unlock, oldest stamp first is not needed: an
   * item left over is still pending at the next unlock because it was never stamped. Nothing here
   * throws: an unlock that failed because a history upload did would be a worse trade than a history
   * that syncs next time.
   */
  private async mirrorPendingHistory(): Promise<void> {
    if (!this.deps.historyMirror || !this.key) return
    const held = this.read()
    if (!held) return
    const pending = Object.entries(held.items)
      .filter(
        ([, item]) => (item.history?.length ?? 0) > 0 && item.historyMirroredAt !== item.updatedAt,
      )
      .map(([id]) => id)
      .slice(0, MAX_HISTORY_MIRROR_ITEMS)
    for (const id of pending) {
      if (!this.key) return
      try {
        await this.syncItemHistory(id)
      } catch {
        // One item's failure does not stop the others, and it stays pending for the next unlock.
      }
    }
  }

  /**
   * The revisions kept beside one item, newest first, with the version in force last. The history
   * panel renders this list; nothing here opens a revision, so nothing here needs the key.
   */
  versions(id: string): VersionRecord[] {
    const v = this.read()
    const item = v?.items[id]
    if (!item) return []
    const kept = item.history ?? []
    const rows: VersionRecord[] = kept.map((revision, index) => ({
      itemId: id,
      version: revisionNumber(revision, index),
      savedAt: revision.savedAt,
      author: revision.author ?? null,
      authorUnverified: false,
      pinned: revision.pinned,
      restoredFrom: null,
      fingerprint: sealedFingerprint(revision.sealed),
      bytes: sealedBytes(revision.sealed),
    }))
    rows.push({
      itemId: id,
      version: inForceNumber(item),
      savedAt: item.updatedAt,
      author: item.author ?? null,
      authorUnverified: false,
      pinned: false,
      // The version in force is what the item holds now, not a revision: the store cannot pin it
      // (`pinVersion` addresses kept revisions only), so the panel must not offer the control.
      inForce: true,
      restoredFrom: null,
      fingerprint: sealedFingerprint(item.sealed),
      bytes: sealedBytes(item.sealed),
    })
    return rows.reverse()
  }

  /** Pin or unpin a kept revision. The version in force is not a revision, so it cannot be pinned. */
  pinVersion(id: string, version: number, pinned: boolean): boolean {
    const v = this.read()
    const item = v?.items[id]
    if (!v || !item) return false
    const history = item.history ?? []
    const index = history.findIndex((revision, i) => revisionNumber(revision, i) === version)
    if (index < 0) return false
    const next = history.map((revision, i) => (i === index ? { ...revision, pinned } : revision))
    this.write({ ...v, items: { ...v.items, [id]: { ...item, history: next } } })
    this.emit()
    return true
  }

  /** Items opened in this unlocked session, with the expiry each carried when it was opened. */
  private readonly opened = new Map<string, Expiry | null>()

  /**
   * The person closed an item they had opened (ENC-075). A read-once item is deleted now, through
   * the same delete path as any item, so no trash copy remains. Returns true when it was deleted.
   */
  closeItem(id: string): boolean {
    const expiry = this.opened.get(id)
    this.opened.delete(id)
    if (expiry === undefined) return false
    return deleteOnClose({ id, expiry, closedAfterOpen: true }) ? this.remove(id) : false
  }

  /**
   * Run at unlock: items whose time has passed are deleted through the normal delete path and leave
   * the list at the same moment (ENC-075). Read-once items wait for close. Returns how many went.
   */
  async sweepExpired(): Promise<number> {
    const items = await this.list()
    const sweep = sweepOnUnlock(
      items.map((i) => ({ id: i.id, expiry: i.expiry ?? null })),
      this.deps.now(),
    )
    let removed = 0
    for (const id of sweep.delete) if (this.remove(id)) removed += 1
    return removed
  }

  remove(id: string): boolean {
    const v = this.read()
    if (!this.key || !v || !v.items[id]) return false
    const items = { ...v.items }
    delete items[id]
    this.write({ ...v, items })
    // The versions go with the item (ENC-380 rule 6). Every removal takes this path - a delete, an
    // expiry at unlock, a read-once close - so the server's copy is dropped here rather than at each
    // caller. A failed request leaves ciphertext for an item id that no longer exists, which the
    // next deletion of that id would clear and which no key here can open.
    void this.deps.historyMirror?.remove?.(v.vaultId, id).catch(() => {})
    this.log('item_deleted', { itemId: id })
    this.touch()
    this.emit()
    return true
  }

  async changePassphrase(
    oldPassphrase: string,
    next: string,
    confirm: string,
  ): Promise<
    { ok: true } | { ok: false; error: 'passphrase_short' | 'passphrase_mismatch' | 'wrong' }
  > {
    const v = this.read()
    if (!v || !this.key) return { ok: false, error: 'wrong' }
    if (next.length < MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'passphrase_short' }
    if (next !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    try {
      const wrapped = await rewrapVaultKey(v.wrapped, oldPassphrase, next, {
        iterations: this.deps.iterations,
      })
      this.write({ ...v, wrapped })
      this.touch()
      this.emit()
      return { ok: true }
    } catch {
      return { ok: false, error: 'wrong' }
    }
  }

  setRelock(partial: Partial<RelockSettings>) {
    const v = this.read()
    if (!v) return
    this.write({ ...v, relock: normalizeRelock({ ...v.relock, ...partial }) })
    this.emit()
  }

  /** Off by default; on only when the person turns it on for this install (ENC-097 rule 1). */
  setWatermarkEnabled(enabled: boolean) {
    const v = this.read()
    if (!v) return
    this.write({ ...v, watermarkEnabled: enabled })
    this.emit()
  }

  setWatermarkHandle(handle: string) {
    const v = this.read()
    if (!v) return
    this.write({ ...v, watermarkHandle: normalizeWatermarkHandle(handle) })
    this.emit()
  }

  setWipeEnabled(enabled: boolean) {
    const v = this.read()
    if (!v) return
    this.write({ ...v, wipeEnabled: enabled })
    this.emit()
  }

  /**
   * Recent activity (ENC-038). Device local, newest last, and readable only while the
   * vault is unlocked: a locked vault answers with nothing at all.
   */
  activity(): AccessRow[] {
    if (!this.key) return []
    return readAccessLog(this.deps.storage, ACCESS_LOG_KEY, this.deps.now())
  }

  /** Writes one local row. Rows carry an id and a field, never a value. */
  private log(action: AccessAction, extra: { itemId?: string; field?: string } = {}) {
    appendAccessRow(this.deps.storage, ACCESS_LOG_KEY, {
      action,
      at: this.deps.now(),
      ...extra,
    })
  }

  /**
   * Destroy the key material first (ENC-1204 rule 1): the vault key goes out of memory and the
   * wrapped copy leaves storage, so every item sealed with it is unreadable from this moment even
   * if its ciphertext is still on the device. `shredItems` is what deletes that ciphertext, and the
   * order between the two is what `runShred` enforces.
   */
  shredKey(): void {
    const raw = this.deps.storage.getItem(VAULT_STORAGE_KEY)
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        delete parsed.wrapped
        this.deps.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(parsed))
      } catch {
        this.deps.storage.removeItem(VAULT_STORAGE_KEY)
      }
    }
    this.key = null
    this.emit()
  }

  /** Delete the ciphertext and the access log, after the key is already gone (ENC-1204 rule 2). */
  shredItems(): void {
    this.deps.storage.removeItem(VAULT_STORAGE_KEY)
    this.deps.storage.removeItem(ACCESS_LOG_KEY)
    this.key = null
    this.emit()
  }

  /** Delete the whole local vault, key first. The screen asks for a typed confirmation first. */
  destroy() {
    this.shredKey()
    this.shredItems()
  }
}

/** Splits a wait in ms into a unit and a whole number rounded UP, for "try again in 5 seconds". */
export function waitParts(ms: number): { unit: 'seconds' | 'minutes'; n: number } {
  if (ms < 60_000) return { unit: 'seconds', n: Math.max(1, Math.ceil(ms / 1000)) }
  return { unit: 'minutes', n: Math.ceil(ms / 60_000) }
}
