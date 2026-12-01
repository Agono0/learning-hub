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
  MIN_PASSPHRASE_LENGTH as RING_MIN_PASSPHRASE_LENGTH,
  VaultCryptoError,
  changePassphrase as ringChangePassphrase,
  createKeyRing,
  createVaultKey,
  isWellFormedSlot,
  gateAttempt,
  initialAttemptState,
  normalizeRelock,
  openItem,
  recordSuccess,
  recordWrong,
  relockReason,
  resetPassphraseWithRecovery,
  rewrapVaultKey,
  rotateRecoveryKey,
  sealItem,
  unlockVaultKey,
  unlockWithPassphrase as ringUnlockWithPassphrase,
  type AttemptState,
  type KeyRing,
  type LockReason,
  type RelockSettings,
  type SealedItem,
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

/**
 * Two stored formats. `v: 1` is the original single wrapped key. `v: 2` is for vaults made with
 * `createWithRecovery`: a key ring with a passphrase slot and a recovery slot wrapping the same data key.
 * A v1 vault is read and unlocked exactly as before and never gains a recovery key.
 */
interface StoredVault {
  v: 1 | 2
  vaultId: string
  wrapped?: WrappedVaultKey
  ring?: KeyRing
  /** v2 only: false until the person ticks "I saved this key" (ENC-060 rule 5). */
  recoveryConfirmed?: boolean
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
      if (!parsed || !parsed.items) return null
      if (parsed.v === 1) {
        if (!parsed.wrapped) return null
      } else if (parsed.v === 2) {
        if (
          !isWellFormedSlot(parsed.ring?.passphrase, 'passphrase') ||
          !isWellFormedSlot(parsed.ring?.recovery, 'recovery')
        )
          return null
      } else {
        return null
      }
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
    if (this.read()) return { ok: false, error: 'exists' }
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'passphrase_short' }
    if (passphrase !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    const vaultId = this.deps.newId()
    const { wrapped, key } = await createVaultKey(passphrase, vaultId, {
      iterations: this.deps.iterations,
    })
    this.write({
      v: 1,
      vaultId,
      wrapped,
      items: {},
      attempts: initialAttemptState(this.deps.bootId),
      relock: DEFAULT_RELOCK,
      wipeEnabled: false,
    })
    this.key = key
    this.touch()
    this.emit()
    return { ok: true }
  }

  /** Opens the data key from whichever stored format the vault has. Ring errors map to the vault's own. */
  private async openKey(v: StoredVault, passphrase: string): Promise<CryptoKey> {
    if (!v.ring) return unlockVaultKey(v.wrapped as WrappedVaultKey, passphrase)
    try {
      return await ringUnlockWithPassphrase(v.ring, passphrase)
    } catch (e) {
      if (!(e instanceof KeyRingError)) throw e
      throw new VaultCryptoError(
        e.code === 'wrong_secret'
          ? 'wrong_passphrase'
          : e.code === 'empty_secret'
            ? 'empty_passphrase'
            : 'bad_params',
      )
    }
  }

  /**
   * Opt-in: make a vault in the v2 format with a recovery key (ENC-060). The recovery key text is returned
   * once and is not stored anywhere. Uses the key ring's 12 character minimum, not the v1 minimum.
   */
  async createWithRecovery(
    passphrase: string,
    confirm: string,
  ): Promise<
    | { ok: true; recoveryKey: string }
    | { ok: false; error: 'passphrase_short' | 'passphrase_mismatch' | 'exists' }
  > {
    if (this.read()) return { ok: false, error: 'exists' }
    if (passphrase.length < RING_MIN_PASSPHRASE_LENGTH)
      return { ok: false, error: 'passphrase_short' }
    if (passphrase !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    const vaultId = this.deps.newId()
    const { ring, key, recoveryDisplay } = await createKeyRing(passphrase, vaultId, {
      iterations: this.deps.iterations,
    })
    this.write({
      v: 2,
      vaultId,
      ring,
      recoveryConfirmed: false,
      items: {},
      attempts: initialAttemptState(this.deps.bootId),
      relock: DEFAULT_RELOCK,
      wipeEnabled: false,
    })
    this.key = key
    this.touch()
    this.emit()
    return { ok: true, recoveryKey: recoveryDisplay }
  }

  /** `none` for a v1 vault or no vault; otherwise whether the key was confirmed saved (drives the warning). */
  recoveryStatus(): 'none' | 'unconfirmed' | 'confirmed' {
    const v = this.read()
    if (!v?.ring) return 'none'
    return v.recoveryConfirmed ? 'confirmed' : 'unconfirmed'
  }

  /** The person ticked "I saved this key". Needs an unlocked v2 vault. */
  confirmRecoverySaved(): boolean {
    const v = this.read()
    if (!v?.ring || !this.key) return false
    this.write({ ...v, recoveryConfirmed: true })
    this.emit()
    return true
  }

  /** Replace the recovery key from an unlocked vault; the old key stops working (ENC-060 rule 6). */
  async newRecoveryKey(
    passphrase: string,
  ): Promise<
    { ok: true; recoveryKey: string } | { ok: false; error: 'locked' | 'not_supported' | 'wrong' }
  > {
    const v = this.read()
    if (!v || !this.key) return { ok: false, error: 'locked' }
    if (!v.ring) return { ok: false, error: 'not_supported' }
    try {
      const rotated = await rotateRecoveryKey(v.ring, passphrase, {
        iterations: this.deps.iterations,
      })
      this.write({ ...v, ring: rotated.ring, recoveryConfirmed: false })
      this.touch()
      this.emit()
      return { ok: true, recoveryKey: rotated.recoveryDisplay }
    } catch {
      return { ok: false, error: 'wrong' }
    }
  }

  /**
   * Forgot the passphrase (ENC-061): the recovery key sets a new passphrase and is replaced by a new key. The
   * vault stays LOCKED; the person then unlocks with the new passphrase, so the recovery key alone never opens
   * the item list. A wrong key follows the same cool-down as a wrong passphrase.
   */
  async recoverWithKey(
    recoveryInput: string,
    next: string,
    confirm: string,
  ): Promise<
    | { ok: true; recoveryKey: string }
    | {
        ok: false
        error:
          | 'no_vault'
          | 'not_supported'
          | 'passphrase_short'
          | 'passphrase_mismatch'
          | 'wait'
          | 'wrong'
        waitMs?: number
        wiped?: boolean
      }
  > {
    const v = this.read()
    if (!v) return { ok: false, error: 'no_vault' }
    if (!v.ring) return { ok: false, error: 'not_supported' }
    if (next.length < RING_MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'passphrase_short' }
    if (next !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    const now = { mono: this.deps.mono(), bootId: this.deps.bootId }
    const gate = gateAttempt(v.attempts, now)
    if (!gate.allowed) return { ok: false, error: 'wait', waitMs: gate.waitMs }
    try {
      const reset = await resetPassphraseWithRecovery(v.ring, recoveryInput, next, {
        iterations: this.deps.iterations,
      })
      const rotated = await rotateRecoveryKey(reset, next, { iterations: this.deps.iterations })
      const ok = recordSuccess(v.attempts, now)
      this.write({ ...v, ring: rotated.ring, recoveryConfirmed: false, attempts: ok.state })
      this.log('unlock')
      this.emit()
      return { ok: true, recoveryKey: rotated.recoveryDisplay }
    } catch {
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
      this.key = await this.openKey(v, passphrase)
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
    return { ok: true, notice: ok.notice }
  }

  lock(reason: LockReason = 'manual') {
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
    const minLength = v.ring ? RING_MIN_PASSPHRASE_LENGTH : MIN_PASSPHRASE_LENGTH
    if (next.length < minLength) return { ok: false, error: 'passphrase_short' }
    if (next !== confirm) return { ok: false, error: 'passphrase_mismatch' }
    try {
      if (v.ring) {
        const ring = await ringChangePassphrase(v.ring, oldPassphrase, next, {
          iterations: this.deps.iterations,
        })
        this.write({ ...v, ring })
        this.touch()
        this.emit()
        return { ok: true }
      }
      if (!v.wrapped) return { ok: false, error: 'wrong' }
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
