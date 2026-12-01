/**
 * The vault key ring (ENC-032, ENC-060, ENC-061, ENC-066): one random data key, wrapped twice.
 * The passphrase copy and the recovery-key copy open the same data key, so either secret unlocks the
 * vault, and changing one never touches the other or any sealed item.
 *
 * Both wraps are AES-256-GCM under a key derived with PBKDF2-HMAC-SHA256 (the same primitives as
 * `sync-crypto.ts` and `vault-key.ts`). The wrap binds the vault id and the method as associated data,
 * so a recovery wrap cannot be replayed into the passphrase slot. A stored row keeps its own
 * iteration count: an older row opens with the parameters it was written with (ENC-066 rule 4) and is
 * upgraded by a re-wrap that is verified by a decrypt before the old copy is replaced.
 *
 * Rows are plain data (`WrappedSlot`); persistence is the caller's job (db `vault_key_records`).
 * A missing or unparsable slot is "not set up", never a half-open vault (ENC-032 rule 5).
 */
import { NONCE_BYTES, SALT_BYTES, VAULT_KEY_BYTES } from './vault-key'
import { generateRecoveryKey, parseRecoveryKey } from './recovery-key'

export type KeyMethod = 'passphrase' | 'recovery'

/** Highest iteration count a stored row may carry (ENC-003 / ENC-066 rule 6). */
export const MAX_ITERATIONS = 2_000_000

/**
 * The key ring's own derivation cost: 600,000 PBKDF2-SHA256 rounds, which is also the floor a stored
 * slot must reach to be opened at all. A slot that claims fewer rounds is refused on read instead of
 * being derived, so a tampered row cannot quietly weaken the guess cost.
 *
 * The v1 single-key path keeps its own floor in `vault-key.ts`, so an existing v1 vault is read
 * exactly as before and this constant never touches it.
 */
export const MIN_RING_ITERATIONS = 600_000
export const DEFAULT_RING_ITERATIONS = 600_000

export interface WrappedSlot {
  v: 1
  method: KeyMethod
  kdf: 'PBKDF2-SHA256'
  iterations: number
  cipher: 'AES-256-GCM'
  salt: string
  iv: string
  wrapped: string
  vaultId: string
  createdAt: string
}

export interface KeyRing {
  passphrase: WrappedSlot
  recovery: WrappedSlot
}

export class KeyRingError extends Error {
  constructor(
    public code:
      | 'wrong_secret'
      | 'not_set_up'
      | 'bad_params'
      | 'empty_secret'
      | 'weak_passphrase'
      | 'verify_failed',
  ) {
    super(code)
    this.name = 'KeyRingError'
  }
}

type Bytes = Uint8Array<ArrayBuffer>
const enc = new TextEncoder()

function random(n: number): Bytes {
  const out = new Uint8Array(new ArrayBuffer(n))
  globalThis.crypto.getRandomValues(out)
  return out
}

function toB64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function fromB64(b64: string): Bytes {
  const bin = atob(b64)
  const out = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function slotAad(vaultId: string, method: KeyMethod): Bytes {
  return enc.encode(`lh-vault-slot/v1|${vaultId}|${method}`) as Bytes
}

/** Passphrase rule (ENC-002): at least 12 characters. */
export const MIN_PASSPHRASE_LENGTH = 12

function checkParams(iterations: number): void {
  if (
    !Number.isInteger(iterations) ||
    iterations < MIN_RING_ITERATIONS ||
    iterations > MAX_ITERATIONS
  ) {
    throw new KeyRingError('bad_params')
  }
}

async function deriveKek(secret: Uint8Array, salt: Bytes, iterations: number): Promise<CryptoKey> {
  if (secret.length === 0) throw new KeyRingError('empty_secret')
  checkParams(iterations)
  const material = await crypto.subtle.importKey('raw', secret as Bytes, 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function wrapRaw(
  raw: Bytes,
  secret: Uint8Array,
  vaultId: string,
  method: KeyMethod,
  iterations: number,
  now: string,
): Promise<WrappedSlot> {
  const salt = random(SALT_BYTES)
  const iv = random(NONCE_BYTES)
  const kek = await deriveKek(secret, salt, iterations)
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: slotAad(vaultId, method) },
      kek,
      raw,
    ),
  )
  return {
    v: 1,
    method,
    kdf: 'PBKDF2-SHA256',
    iterations,
    cipher: 'AES-256-GCM',
    salt: toB64(salt),
    iv: toB64(iv),
    wrapped: toB64(sealed),
    vaultId,
    createdAt: now,
  }
}

/** Structural check of a stored slot: anything else reads as "not set up". */
export function isWellFormedSlot(slot: unknown, method?: KeyMethod): slot is WrappedSlot {
  if (!slot || typeof slot !== 'object') return false
  const s = slot as Partial<WrappedSlot>
  if (s.v !== 1 || s.kdf !== 'PBKDF2-SHA256' || s.cipher !== 'AES-256-GCM') return false
  if (s.method !== 'passphrase' && s.method !== 'recovery') return false
  if (method && s.method !== method) return false
  if (typeof s.vaultId !== 'string' || s.vaultId.length === 0) return false
  if (typeof s.iterations !== 'number' || !Number.isInteger(s.iterations)) return false
  if (s.iterations < MIN_RING_ITERATIONS || s.iterations > MAX_ITERATIONS) return false
  for (const f of [s.salt, s.iv, s.wrapped]) {
    if (typeof f !== 'string' || f.length === 0) return false
    try {
      atob(f)
    } catch {
      return false
    }
  }
  return true
}

async function unwrapRaw(slot: WrappedSlot, secret: Uint8Array): Promise<Bytes> {
  if (!isWellFormedSlot(slot)) throw new KeyRingError('not_set_up')
  const kek = await deriveKek(secret, fromB64(slot.salt), slot.iterations)
  try {
    const raw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(slot.iv), additionalData: slotAad(slot.vaultId, slot.method) },
      kek,
      fromB64(slot.wrapped),
    )
    const out = new Uint8Array(new ArrayBuffer(raw.byteLength))
    out.set(new Uint8Array(raw))
    if (out.length !== VAULT_KEY_BYTES) throw new KeyRingError('not_set_up')
    return out
  } catch (e) {
    if (e instanceof KeyRingError) throw e
    // A wrong secret and a tampered wrap fail the same GCM tag on purpose.
    throw new KeyRingError('wrong_secret')
  }
}

async function importDataKey(raw: Bytes): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export interface CreatedKeyRing {
  ring: KeyRing
  /** In-memory data key for sealing items; never serialised. */
  key: CryptoKey
  /** The recovery key text, shown once (ENC-060 rule 4). Callers must not store it. */
  recoveryDisplay: string
}

export interface CreateKeyRingOptions {
  iterations?: number
  now?: () => string
}

/** Make a vault: a random data key wrapped by the passphrase and by a fresh recovery key. */
export async function createKeyRing(
  passphrase: string,
  vaultId: string,
  opts: CreateKeyRingOptions = {},
): Promise<CreatedKeyRing> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) throw new KeyRingError('weak_passphrase')
  const iterations = opts.iterations ?? DEFAULT_RING_ITERATIONS
  checkParams(iterations)
  const now = (opts.now ?? (() => new Date().toISOString()))()
  const raw = random(VAULT_KEY_BYTES)
  const recovery = generateRecoveryKey()
  try {
    const passSlot = await wrapRaw(
      raw,
      enc.encode(passphrase),
      vaultId,
      'passphrase',
      iterations,
      now,
    )
    const recSlot = await wrapRaw(raw, recovery.raw, vaultId, 'recovery', iterations, now)
    const key = await importDataKey(raw)
    return {
      ring: { passphrase: passSlot, recovery: recSlot },
      key,
      recoveryDisplay: recovery.display,
    }
  } finally {
    raw.fill(0)
    recovery.raw.fill(0)
  }
}

/** Open the vault with the passphrase. */
export async function unlockWithPassphrase(ring: KeyRing, passphrase: string): Promise<CryptoKey> {
  if (!isWellFormedSlot(ring?.passphrase, 'passphrase')) throw new KeyRingError('not_set_up')
  const raw = await unwrapRaw(ring.passphrase, enc.encode(passphrase))
  try {
    return await importDataKey(raw)
  } finally {
    raw.fill(0)
  }
}

/** Open the vault with the recovery key text (ENC-061). A typo is refused before any derivation. */
export async function unlockWithRecovery(ring: KeyRing, recoveryInput: string): Promise<CryptoKey> {
  if (!isWellFormedSlot(ring?.recovery, 'recovery')) throw new KeyRingError('not_set_up')
  const secret = parseRecoveryKey(recoveryInput)
  const raw = await unwrapRaw(ring.recovery, secret)
  secret.fill(0)
  try {
    return await importDataKey(raw)
  } finally {
    raw.fill(0)
  }
}

/**
 * Change the passphrase (ENC-007, ENC-032 rule 4): rewrap the data key and leave the recovery slot and
 * every sealed item untouched. Verifies the new slot by a decrypt before returning it.
 */
export async function changePassphrase(
  ring: KeyRing,
  oldPassphrase: string,
  newPassphrase: string,
  opts: CreateKeyRingOptions = {},
): Promise<KeyRing> {
  if (newPassphrase.length < MIN_PASSPHRASE_LENGTH) throw new KeyRingError('weak_passphrase')
  const raw = await unwrapRaw(ring.passphrase, enc.encode(oldPassphrase))
  try {
    const iterations =
      opts.iterations ?? Math.max(ring.passphrase.iterations, DEFAULT_RING_ITERATIONS)
    const now = (opts.now ?? (() => new Date().toISOString()))()
    const slot = await wrapRaw(
      raw,
      enc.encode(newPassphrase),
      ring.passphrase.vaultId,
      'passphrase',
      iterations,
      now,
    )
    await verifySlot(slot, enc.encode(newPassphrase), raw)
    return { passphrase: slot, recovery: ring.recovery }
  } finally {
    raw.fill(0)
  }
}

/**
 * Set a new passphrase from the recovery key, for a person who forgot the old one (ENC-061 rule 3).
 * The recovery slot stays valid.
 */
export async function resetPassphraseWithRecovery(
  ring: KeyRing,
  recoveryInput: string,
  newPassphrase: string,
  opts: CreateKeyRingOptions = {},
): Promise<KeyRing> {
  if (newPassphrase.length < MIN_PASSPHRASE_LENGTH) throw new KeyRingError('weak_passphrase')
  const secret = parseRecoveryKey(recoveryInput)
  const raw = await unwrapRaw(ring.recovery, secret)
  secret.fill(0)
  try {
    const iterations =
      opts.iterations ?? Math.max(ring.passphrase?.iterations ?? 0, DEFAULT_RING_ITERATIONS)
    const now = (opts.now ?? (() => new Date().toISOString()))()
    const slot = await wrapRaw(
      raw,
      enc.encode(newPassphrase),
      ring.recovery.vaultId,
      'passphrase',
      iterations,
      now,
    )
    await verifySlot(slot, enc.encode(newPassphrase), raw)
    return { passphrase: slot, recovery: ring.recovery }
  } finally {
    raw.fill(0)
  }
}

/**
 * Make a new recovery key from an unlocked vault (ENC-060 rule 6). The old recovery slot is replaced, so
 * the old key stops working. Needs the passphrase: only an unlocked vault can do this.
 */
export async function rotateRecoveryKey(
  ring: KeyRing,
  passphrase: string,
  opts: CreateKeyRingOptions = {},
): Promise<{ ring: KeyRing; recoveryDisplay: string }> {
  const raw = await unwrapRaw(ring.passphrase, enc.encode(passphrase))
  const recovery = generateRecoveryKey()
  try {
    const iterations =
      opts.iterations ?? Math.max(ring.recovery.iterations, DEFAULT_RING_ITERATIONS)
    const now = (opts.now ?? (() => new Date().toISOString()))()
    const slot = await wrapRaw(
      raw,
      recovery.raw,
      ring.passphrase.vaultId,
      'recovery',
      iterations,
      now,
    )
    await verifySlot(slot, recovery.raw, raw)
    return {
      ring: { passphrase: ring.passphrase, recovery: slot },
      recoveryDisplay: recovery.display,
    }
  } finally {
    raw.fill(0)
    recovery.raw.fill(0)
  }
}

async function verifySlot(slot: WrappedSlot, secret: Uint8Array, expected: Bytes): Promise<void> {
  const again = await unwrapRaw(slot, secret).catch(() => {
    throw new KeyRingError('verify_failed')
  })
  let diff = again.length ^ expected.length
  for (let i = 0; i < Math.max(again.length, expected.length); i++)
    diff |= (again[i] ?? 0) ^ (expected[i] ?? 0)
  again.fill(0)
  if (diff !== 0) throw new KeyRingError('verify_failed')
}

/** ENC-066: is a stored slot below the current default? An outdated slot still opens. */
export function isOutdated(slot: WrappedSlot, current = DEFAULT_RING_ITERATIONS): boolean {
  return slot.iterations < current
}

export interface UpgradeOffer {
  outdated: ('passphrase' | 'recovery')[]
  /** Offered once per app version (ENC-066 rule 5). */
  shouldOffer: boolean
}

/** Which slots are outdated, and whether to offer the upgrade for this app version. */
export function upgradeOffer(
  ring: KeyRing,
  appVersion: string,
  lastOfferedVersion: string | null,
  current = DEFAULT_RING_ITERATIONS,
): UpgradeOffer {
  const outdated: UpgradeOffer['outdated'] = []
  if (isOutdated(ring.passphrase, current)) outdated.push('passphrase')
  if (isOutdated(ring.recovery, current)) outdated.push('recovery')
  return { outdated, shouldOffer: outdated.length > 0 && lastOfferedVersion !== appVersion }
}

/**
 * Upgrade the passphrase slot to the current iteration count (ENC-066 rule 2): rewrap, verify by a
 * decrypt, then return the replacement. The caller deletes the old row only after storing this one.
 * The recovery slot cannot be upgraded here because its secret is not held; it is upgraded by
 * `rotateRecoveryKey`, and `upgradeOffer` says so.
 */
export async function upgradePassphraseSlot(
  ring: KeyRing,
  passphrase: string,
  opts: CreateKeyRingOptions = {},
): Promise<KeyRing> {
  const iterations = opts.iterations ?? DEFAULT_RING_ITERATIONS
  checkParams(iterations)
  if (ring.passphrase.iterations >= iterations) return ring
  const raw = await unwrapRaw(ring.passphrase, enc.encode(passphrase))
  try {
    const now = (opts.now ?? (() => new Date().toISOString()))()
    const slot = await wrapRaw(
      raw,
      enc.encode(passphrase),
      ring.passphrase.vaultId,
      'passphrase',
      iterations,
      now,
    )
    await verifySlot(slot, enc.encode(passphrase), raw)
    return { passphrase: slot, recovery: ring.recovery }
  } finally {
    raw.fill(0)
  }
}
