/**
 * The private vault key hierarchy. A random 256 bit vault key seals every item; the
 * key itself is wrapped by a key derived from the passphrase (PBKDF2-SHA256 at
 * `DEFAULT_PBKDF2_ITERATIONS`, AES-256-GCM, the same primitives as `sync-crypto.ts`).
 *
 * Why a wrapped key and not the passphrase directly: changing the passphrase rewraps
 * one 32 byte key and re-encrypts no item, and a wrong passphrase fails at the wrap
 * (the GCM tag), before any item is touched.
 *
 * Each sealed item binds its id and the vault id as associated data, so a ciphertext
 * moved to another item or another vault fails to open. A fresh 12 byte nonce is drawn
 * for every seal. This file is runtime neutral Web Crypto, like `sync-crypto.ts`.
 *
 * Limits: this protects data at rest against someone without the passphrase. It hides the
 * plaintext length only to a size bucket (256 bytes up to 1 MiB): a sealed item's ciphertext
 * length shows which bucket it falls in, never its exact length, and rows sealed before
 * version 2 keep their exact length. It does not hide the item count or timestamps from the
 * store, and it cannot protect a weak passphrase from an offline guess.
 */
import { DEFAULT_PBKDF2_ITERATIONS } from '../sync-crypto'
import { formatRecoveryKey, generateRecoveryKey, parseRecoveryKey } from './recovery-key'
import { LENGTH_PREFIX_BYTES, MAX_ITEM_BYTES, padPlaintext, unpadPlaintext } from '../vault/padding'

export const VAULT_KEY_BYTES = 32
export const NONCE_BYTES = 12
export const SALT_BYTES = 16
export const MIN_ITERATIONS = 10_000
/**
 * A ceiling on the stored iteration count. The count comes from the row, so a corrupt or hostile
 * value would otherwise make the client derive for minutes: a hang on a phone and worse on a
 * battery. Above this the row is refused as bad_params rather than silently clamped, because a
 * clamped read would succeed with a weaker derivation than the row asked for.
 */
export const MAX_ITERATIONS = 2_000_000

export interface WrappedVaultKey {
  v: 1
  /**
   * Which secret opens this wrap. Absent means `passphrase`: every row written before the
   * recovery slot existed has no method, and it must keep opening with the passphrase.
   */
  method?: 'passphrase' | 'recovery'
  kdf: 'PBKDF2-SHA256'
  iterations: number
  cipher: 'AES-256-GCM'
  salt: string
  iv: string
  wrapped: string
  vaultId: string
}

/** Version 2 pads the plaintext to a size bucket before sealing; version 1 did not. */
export const SEALED_PADDED_VERSION = 2

export interface SealedItem {
  /**
   * 1 = sealed before padding was wired, so its ciphertext length is its plaintext length.
   * 2 = padded to a size bucket. The version is bound into the associated data, so a row
   * whose version is edited fails to open instead of decoding as garbage.
   */
  v: 1 | typeof SEALED_PADDED_VERSION
  iv: string
  ciphertext: string
}

export class VaultCryptoError extends Error {
  constructor(
    public code: 'wrong_passphrase' | 'bad_item' | 'bad_params' | 'empty_passphrase' | 'too_large',
  ) {
    super(code)
    this.name = 'VaultCryptoError'
  }
}

type Bytes = Uint8Array<ArrayBuffer>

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

/**
 * `getRandomValues` refuses a view over 65,536 bytes, and the padding filler can be up to a
 * megabyte, so the fill is chunked. A single call for a 12 byte nonce or a 16 byte salt is
 * unchanged in effect.
 */
function random(n: number): Bytes {
  const out = new Uint8Array(new ArrayBuffer(n))
  for (let i = 0; i < n; i += 65_536) {
    globalThis.crypto.getRandomValues(out.subarray(i, Math.min(i + 65_536, n)))
  }
  return out
}

const enc = new TextEncoder()

async function kekFromPassphrase(
  passphrase: string,
  salt: Bytes,
  iterations: number,
): Promise<CryptoKey> {
  if (passphrase.length === 0) throw new VaultCryptoError('empty_passphrase')
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS) {
    throw new VaultCryptoError('bad_params')
  }
  if (iterations > MAX_ITERATIONS) throw new VaultCryptoError('bad_params')
  const material = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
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

function wrapAad(vaultId: string): Bytes {
  return enc.encode(`lh-vault-key/v1|${vaultId}`) as Bytes
}

/**
 * A recovery wrap carries its own associated data, so a recovery slot can never be read as a
 * passphrase slot or the other way round, even if a stored record is edited to swap them.
 */
function recoveryAad(vaultId: string): Bytes {
  return enc.encode(`lh-vault-key-recovery/v1|${vaultId}`) as Bytes
}

/**
 * The version is part of the associated data, which is why an edited `v` cannot be used to
 * re-read a row under the other format: the tag fails first. Version 1 keeps the exact string
 * it always used, so every row sealed before padding was wired still authenticates.
 */
function itemAad(vaultId: string, itemId: string, version: 1 | 2 = 1): Bytes {
  return enc.encode(`lh-vault-item/v${version}|${vaultId}|${itemId}`) as Bytes
}

export interface CreatedVault {
  wrapped: WrappedVaultKey
  /**
   * The same data key, wrapped by a fresh recovery key (ENC-060). A person who forgets the
   * passphrase opens the vault with this instead of losing it.
   */
  recoveryWrapped: WrappedVaultKey
  /** The grouped recovery key for the one-shot display. Callers must not persist it. */
  recoveryDisplay: string
  /** The raw key is returned once so the caller can keep it in memory; it is never serialized. */
  key: CryptoKey
}

async function importItemKey(raw: Bytes): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function createVaultKey(
  passphrase: string,
  vaultId: string,
  opts: { iterations?: number } = {},
): Promise<CreatedVault> {
  const iterations = opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS
  const salt = random(SALT_BYTES)
  const iv = random(NONCE_BYTES)
  const raw = random(VAULT_KEY_BYTES)
  const recovery = generateRecoveryKey()
  try {
    const kek = await kekFromPassphrase(passphrase, salt, iterations)
    const wrapped = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: wrapAad(vaultId) },
        kek,
        raw,
      ),
    )
    // The recovery slot wraps the same 32 bytes, with its own salt and nonce, derived from the
    // recovery key itself. Two wraps, one data key: that is what makes recovery a way back in
    // rather than a second vault.
    const recoverySalt = random(SALT_BYTES)
    const recoveryIv = random(NONCE_BYTES)
    const recoveryKek = await kekFromPassphrase(recovery.display, recoverySalt, iterations)
    const recoveryWrapped = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: recoveryIv, additionalData: recoveryAad(vaultId) },
        recoveryKek,
        raw,
      ),
    )
    const key = await importItemKey(raw)
    return {
      key,
      recoveryDisplay: recovery.display,
      wrapped: {
        v: 1,
        kdf: 'PBKDF2-SHA256',
        iterations,
        cipher: 'AES-256-GCM',
        salt: toB64(salt),
        iv: toB64(iv),
        wrapped: toB64(wrapped),
        vaultId,
      },
      recoveryWrapped: {
        v: 1,
        method: 'recovery',
        kdf: 'PBKDF2-SHA256',
        iterations,
        cipher: 'AES-256-GCM',
        salt: toB64(recoverySalt),
        iv: toB64(recoveryIv),
        wrapped: toB64(recoveryWrapped),
        vaultId,
      },
    }
  } finally {
    raw.fill(0)
    recovery.raw.fill(0)
  }
}

async function unwrapRaw(wrapped: WrappedVaultKey, passphrase: string): Promise<Bytes> {
  const kek = await kekFromPassphrase(passphrase, fromB64(wrapped.salt), wrapped.iterations)
  try {
    const raw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(wrapped.iv), additionalData: wrapAad(wrapped.vaultId) },
      kek,
      fromB64(wrapped.wrapped),
    )
    return new Uint8Array(raw)
  } catch {
    // The tag failed: a wrong passphrase and a tampered wrap look the same on purpose.
    throw new VaultCryptoError('wrong_passphrase')
  }
}

/**
 * Open the vault with the recovery key instead of the passphrase (ENC-060).
 *
 * The typed key is parsed and re-formatted first, so spacing, case and dashes do not matter and a
 * typo fails on the check suffix before any key derivation. A slot that is not a recovery wrap is
 * refused rather than attempted, so a passphrase row cannot be probed with a recovery key.
 */
export async function unlockVaultKeyWithRecovery(
  recoveryWrapped: WrappedVaultKey,
  recoveryInput: string,
): Promise<CryptoKey> {
  if (recoveryWrapped.method !== 'recovery') throw new VaultCryptoError('bad_params')
  const parsed = parseRecoveryKey(recoveryInput)
  let canonical: string
  try {
    canonical = formatRecoveryKey(parsed)
  } finally {
    parsed.fill(0)
  }
  const kek = await kekFromPassphrase(
    canonical,
    fromB64(recoveryWrapped.salt),
    recoveryWrapped.iterations,
  )
  let opened: Bytes
  try {
    opened = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: fromB64(recoveryWrapped.iv),
          additionalData: recoveryAad(recoveryWrapped.vaultId),
        },
        kek,
        fromB64(recoveryWrapped.wrapped),
      ),
    )
  } catch {
    // A wrong recovery key and a tampered wrap look the same on purpose.
    throw new VaultCryptoError('wrong_passphrase')
  }
  try {
    return await importItemKey(opened)
  } finally {
    opened.fill(0)
  }
}

export async function unlockVaultKey(
  wrapped: WrappedVaultKey,
  passphrase: string,
): Promise<CryptoKey> {
  const raw = await unwrapRaw(wrapped, passphrase)
  const key = await importItemKey(raw as Bytes)
  raw.fill(0)
  return key
}

/** Change the passphrase: one 32 byte key is rewrapped and no item is re-encrypted. */
export async function rewrapVaultKey(
  wrapped: WrappedVaultKey,
  oldPassphrase: string,
  newPassphrase: string,
  opts: { iterations?: number } = {},
): Promise<WrappedVaultKey> {
  const raw = await unwrapRaw(wrapped, oldPassphrase)
  const iterations = opts.iterations ?? Math.max(wrapped.iterations, DEFAULT_PBKDF2_ITERATIONS)
  const salt = random(SALT_BYTES)
  const iv = random(NONCE_BYTES)
  const kek = await kekFromPassphrase(newPassphrase, salt, iterations)
  const out = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: wrapAad(wrapped.vaultId) },
      kek,
      raw as Bytes,
    ),
  )
  raw.fill(0)
  return {
    ...wrapped,
    iterations,
    salt: toB64(salt),
    iv: toB64(iv),
    wrapped: toB64(out),
  }
}

/**
 * Seal one item, padding it to a size bucket first (spec 27.17, ENC-161). The length prefix and
 * the bucket both live inside the ciphertext, so the store sees only the bucket size.
 */
export async function sealItem(
  key: CryptoKey,
  vaultId: string,
  itemId: string,
  plaintext: string,
): Promise<SealedItem> {
  const body = enc.encode(plaintext)
  if (body.byteLength > MAX_ITEM_BYTES - LENGTH_PREFIX_BYTES) {
    throw new VaultCryptoError('too_large')
  }
  const iv = random(NONCE_BYTES)
  const padded = padPlaintext(body, random)
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: itemAad(vaultId, itemId, SEALED_PADDED_VERSION) },
      key,
      padded as Bytes,
    ),
  )
  return { v: SEALED_PADDED_VERSION, iv: toB64(iv), ciphertext: toB64(ct) }
}

/**
 * Open one item. Version 2 is unpadded after decryption; version 1 is returned as it is,
 * because a row sealed before padding was wired was never padded and unpadding it would strip
 * real bytes. The version is what decides, never the length: a legacy plaintext whose length
 * happens to equal a bucket size is indistinguishable from a padded row by length alone.
 */
export async function openItem(
  key: CryptoKey,
  vaultId: string,
  itemId: string,
  sealed: SealedItem,
): Promise<string> {
  if (sealed.v !== 1 && sealed.v !== SEALED_PADDED_VERSION) throw new VaultCryptoError('bad_item')
  try {
    const pt = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: fromB64(sealed.iv),
          additionalData: itemAad(vaultId, itemId, sealed.v),
        },
        key,
        fromB64(sealed.ciphertext),
      ),
    )
    return new TextDecoder().decode(sealed.v === SEALED_PADDED_VERSION ? unpadPlaintext(pt) : pt)
  } catch {
    throw new VaultCryptoError('bad_item')
  }
}
