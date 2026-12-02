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
import {
  ACCESS_LOG_KEY,
  DEFAULT_RELOCK,
  WATERMARK_DEFAULT_ENABLED,
  WATERMARK_DEFAULT_HANDLE,
  normalizeWatermarkHandle,
  appendAccessRow,
  readAccessLog,
  type AccessAction,
  type AccessRow,
  KeyRingError,
  VaultCryptoError,
  createKeyRing,
  gateAttempt,
  initialAttemptState,
  normalizeRelock,
  openItem,
  recordSuccess,
  recordWrong,
  relockReason,
  changePassphrase as changeRingPassphrase,
  rewrapVaultKey,
  sealItem,
  unlockWithPassphrase,
  unlockWithRecovery,
  unlockVaultKey,
  type AttemptState,
  type LockReason,
  type RelockSettings,
  type KeyRing,
  type SealedItem,
  type WrappedSlot,
  type WrappedVaultKey,
} from '@learning-hub/core'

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
}

interface StoredVault {
  v: 1
  vaultId: string
  wrapped: WrappedVaultKey
  /** The same data key wrapped by the recovery key (ENC-060). Absent on a vault made before it. */
  recovery?: WrappedSlot
  /** When the person proved they had written the recovery key down (ENC-060 rule 5). */
  recoveryConfirmedAt?: number
  items: Record<string, StoredItem>
  attempts: AttemptState
  relock: RelockSettings
  wipeEnabled: boolean
  watermarkEnabled?: boolean
  watermarkHandle?: string
}

export interface VaultItem {
  id: string
  title: string
  body: string
  updatedAt: number
}

export type VaultStatus = 'none' | 'locked' | 'unlocked'

export type CreateResult =
  { ok: true } | { ok: false; error: 'passphrase_short' | 'passphrase_mismatch' | 'exists' }

export type UnlockResult =
  | { ok: true; notice: { wrongCount: number; lastWrongWallMs: number } | null }
  | { ok: false; error: 'wait'; waitMs: number }
  | { ok: false; error: 'wrong'; waitMs: number; wiped: boolean }
  | { ok: false; error: 'no_vault' | 'unreadable' }

export type ItemResult =
  | { ok: true; item: VaultItem }
  | { ok: false; error: 'locked' | 'title_empty' | 'too_long' | 'too_many' | 'not_found' }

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
}

export class PrivateVaultController {
  private pendingRecovery: string | null = null
  private creating: Promise<CreateResult> | null = null

  private key: CryptoKey | null = null
  private lastInputMono = 0
  private backgroundSinceMono: number | null = null
  private pickerOpenSinceMono: number | null = null
  private listeners = new Set<() => void>()
  /** The key's vault id and the notice are kept for the screen. */
  lastLockReason: LockReason | null = null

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
      return { ...parsed, relock: normalizeRelock(parsed.relock) }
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
    // Two submits in the same tick (a double click, or Enter held down) must not make two vaults:
    // the second write would replace the first, and the recovery key already on screen would open
    // nothing. The second caller waits on the first and gets its answer.
    if (this.creating) return this.creating
    this.creating = this.doCreate(passphrase, confirm)
    try {
      return await this.creating
    } finally {
      this.creating = null
    }
  }

  private async doCreate(passphrase: string, confirm: string): Promise<CreateResult> {
    if (this.read()) return { ok: false, error: 'exists' }
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'passphrase_short' }
    if (passphrase !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    const vaultId = this.deps.newId()
    // A key ring, not a single wrapped key: the same data key is wrapped twice, once by the
    // passphrase and once by a recovery key, so losing the passphrase is survivable.
    const { ring, key, recoveryDisplay } = await createKeyRing(passphrase, vaultId, {
      iterations: this.deps.iterations,
    })
    this.write({
      v: 1,
      vaultId,
      wrapped: ring.passphrase,
      recovery: ring.recovery,
      items: {},
      attempts: initialAttemptState(this.deps.bootId),
      relock: DEFAULT_RELOCK,
      wipeEnabled: false,
    })
    this.key = key
    // Shown once, by the screen that made the vault, and never stored (ENC-060 rule 4).
    this.pendingRecovery = recoveryDisplay
    this.touch()
    this.emit()
    return { ok: true }
  }

  /**
   * The recovery key text while it is on screen. It is never written to storage; it is dropped as
   * soon as the person confirms they wrote it down, or the vault locks.
   */
  recoveryDisplay(): string | null {
    return this.pendingRecovery
  }

  /** Record that the person proved they had written the recovery key down. */
  confirmRecovery(): boolean {
    const v = this.read()
    if (!v) return false
    this.pendingRecovery = null
    this.write({ ...v, recoveryConfirmedAt: this.deps.now() })
    this.log('recovery_confirmed')
    this.emit()
    return true
  }

  /** Whether a recovery key exists and the person has confirmed they wrote it down. */
  recoveryState(): 'none' | 'unconfirmed' | 'confirmed' {
    const v = this.read()
    if (!v?.recovery) return 'none'
    return v.recoveryConfirmedAt ? 'confirmed' : 'unconfirmed'
  }

  /**
   * Open the vault with the recovery key (ENC-060). The attempt gate is shared with the passphrase
   * path, so a recovery key cannot be brute forced faster than a passphrase.
   */
  async unlockWithRecoveryKey(input: string): Promise<UnlockResult> {
    if (this.isUnreadable()) return { ok: false, error: 'unreadable' }
    const v = this.read()
    if (!v) return { ok: false, error: 'no_vault' }
    if (!v.recovery) return { ok: false, error: 'no_vault' }
    const gate = gateAttempt(v.attempts, {
      mono: this.deps.mono(),
      bootId: this.deps.bootId,
    })
    if (!gate.allowed) return { ok: false, error: 'wait', waitMs: gate.waitMs }
    const ring: KeyRing = { passphrase: v.wrapped as WrappedSlot, recovery: v.recovery }
    try {
      this.key = await unlockWithRecovery(ring, input)
    } catch {
      const wrong = recordWrong(
        v.attempts,
        { mono: this.deps.mono(), bootId: this.deps.bootId },
        this.deps.now(),
        { wipeEnabled: v.wipeEnabled },
      )
      this.log('unlock_failed')
      this.write({ ...v, attempts: wrong.state })
      if (wrong.wipe) {
        this.deps.storage.removeItem(VAULT_STORAGE_KEY)
        this.key = null
        this.emit()
        return { ok: false, error: 'wrong', waitMs: 0, wiped: true }
      }
      this.emit()
      return { ok: false, error: 'wrong', waitMs: wrong.waitMs, wiped: false }
    }
    const ok = recordSuccess(v.attempts, {
      mono: this.deps.mono(),
      bootId: this.deps.bootId,
    })
    this.write({ ...v, attempts: ok.state })
    this.log('unlock')
    this.lastLockReason = null
    this.touch()
    this.emit()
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
      // A vault made as a key ring wraps the same data key twice with its own AAD; a vault made
      // before recovery keys existed has one slot and keeps the older path.
      this.key = v.recovery
        ? await unlockWithPassphrase(
            { passphrase: v.wrapped as WrappedSlot, recovery: v.recovery },
            passphrase,
          )
        : await unlockVaultKey(v.wrapped, passphrase)
    } catch (e) {
      // Two slot shapes throw two different errors: a vault from before recovery keys raises
      // VaultCryptoError, a key ring raises KeyRingError. Only a structural failure means the
      // stored vault cannot be read at all; a wrong secret counts against the gate either way.
      const structural =
        (e instanceof VaultCryptoError && e.code === 'bad_params') ||
        (e instanceof KeyRingError && (e.code === 'bad_params' || e.code === 'not_set_up'))
      if (structural) return { ok: false, error: 'unreadable' }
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
    return { ok: true, notice: ok.notice }
  }

  lock(reason: LockReason = 'manual') {
    // The recovery key text never outlives the unlocked screen it was shown on.
    this.pendingRecovery = null
    if (!this.key) return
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

  /** Call on a timer; locks when the policy says so and reports the reason. */
  tick(): LockReason | null {
    if (!this.key) return null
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
   * Opens one item's value (ENC-096, ENC-098). The unlock state is read here, at the call,
   * not by the caller: a reveal that starts before a lock and finishes after it is refused
   * and nothing is returned. The row is written only when the reveal succeeds.
   */
  async reveal(
    id: string,
  ): Promise<{ ok: true; item: VaultItem } | { ok: false; error: 'locked' | 'not_found' }> {
    const key = this.key
    const v = this.read()
    if (!key || !v) return { ok: false, error: 'locked' }
    const stored = v.items[id]
    if (!stored) return { ok: false, error: 'not_found' }
    let plain: { title: string; body: string }
    try {
      plain = JSON.parse(await openItem(key, v.vaultId, id, stored.sealed)) as {
        title: string
        body: string
      }
    } catch {
      return { ok: false, error: 'not_found' }
    }
    // A lock during the await drops the value instead of rendering it.
    if (this.key !== key) return { ok: false, error: 'locked' }
    this.log('reveal', { itemId: id })
    return {
      ok: true,
      item: { id, title: plain.title, body: plain.body, updatedAt: stored.updatedAt },
    }
  }

  async list(): Promise<VaultItem[]> {
    const v = this.read()
    if (!this.key || !v) return []
    const out: VaultItem[] = []
    for (const [id, it] of Object.entries(v.items)) {
      try {
        const plain = JSON.parse(await openItem(this.key, v.vaultId, id, it.sealed)) as {
          title: string
          body: string
        }
        out.push({ id, title: plain.title, body: plain.body, updatedAt: it.updatedAt })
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
    return Object.keys(v.items).length - (await this.list()).length
  }

  async save(input: { id?: string; title: string; body: string }): Promise<ItemResult> {
    const v = this.read()
    if (!this.key || !v) return { ok: false, error: 'locked' }
    const title = input.title.trim()
    if (title === '') return { ok: false, error: 'title_empty' }
    if (title.length > MAX_TITLE_LENGTH || input.body.length > MAX_BODY_LENGTH) {
      return { ok: false, error: 'too_long' }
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
      JSON.stringify({ title, body: input.body }),
    )
    const updatedAt = this.deps.now()
    this.write({ ...v, items: { ...v.items, [id]: { sealed, updatedAt } } })
    this.log(input.id ? 'item_updated' : 'item_created', { itemId: id })
    this.touch()
    this.emit()
    return { ok: true, item: { id, title, body: input.body, updatedAt } }
  }

  remove(id: string): boolean {
    const v = this.read()
    if (!this.key || !v || !v.items[id]) return false
    const items = { ...v.items }
    delete items[id]
    this.write({ ...v, items })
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
      // A key ring keeps the recovery slot as it is and rewraps only the passphrase slot; a vault
      // from before recovery keys has the single slot the older helper expects.
      const wrapped = v.recovery
        ? (
            await changeRingPassphrase(
              { passphrase: v.wrapped as WrappedSlot, recovery: v.recovery },
              oldPassphrase,
              next,
              { iterations: this.deps.iterations },
            )
          ).passphrase
        : await rewrapVaultKey(v.wrapped, oldPassphrase, next, {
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

  /** Delete the whole local vault. The screen asks for a typed confirmation first. */
  destroy() {
    this.deps.storage.removeItem(VAULT_STORAGE_KEY)
    this.deps.storage.removeItem(ACCESS_LOG_KEY)
    this.key = null
    this.emit()
  }
}

/** Splits a wait in ms into a unit and a whole number rounded UP, for "try again in 5 seconds". */
export function waitParts(ms: number): { unit: 'seconds' | 'minutes'; n: number } {
  if (ms < 60_000) return { unit: 'seconds', n: Math.max(1, Math.ceil(ms / 1000)) }
  return { unit: 'minutes', n: Math.ceil(ms / 60_000) }
}
