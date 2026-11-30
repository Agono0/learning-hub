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
 * Limits: this protects data at rest against someone without the passphrase. It does not
 * hide item sizes, the item count or timestamps from the store, and it cannot protect a
 * weak passphrase from an offline guess.
 */
import { DEFAULT_PBKDF2_ITERATIONS } from '../sync-crypto'

export const VAULT_KEY_BYTES = 32
export const NONCE_BYTES = 12
export const SALT_BYTES = 16
export const MIN_ITERATIONS = 10_000

export interface WrappedVaultKey {
  v: 1
  kdf: 'PBKDF2-SHA256'
  iterations: number
  cipher: 'AES-256-GCM'
  salt: string
  iv: string
  wrapped: string
  vaultId: string
}

export interface SealedItem {
  v: 1
  iv: string
  ciphertext: string
}

export class VaultCryptoError extends Error {
  constructor(public code: 'wrong_passphrase' | 'bad_item' | 'bad_params' | 'empty_passphrase') {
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

function random(n: number): Bytes {
  const out = new Uint8Array(new ArrayBuffer(n))
  globalThis.crypto.getRandomValues(out)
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

function itemAad(vaultId: string, itemId: string): Bytes {
  return enc.encode(`lh-vault-item/v1|${vaultId}|${itemId}`) as Bytes
}

export interface CreatedVault {
  wrapped: WrappedVaultKey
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
  const kek = await kekFromPassphrase(passphrase, salt, iterations)
  const wrapped = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: wrapAad(vaultId) },
      kek,
      raw,
    ),
  )
  const key = await importItemKey(raw)
  raw.fill(0)
  return {
    key,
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

export async function sealItem(
  key: CryptoKey,
  vaultId: string,
  itemId: string,
  plaintext: string,
): Promise<SealedItem> {
  const iv = random(NONCE_BYTES)
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: itemAad(vaultId, itemId) },
      key,
      enc.encode(plaintext),
    ),
  )
  return { v: 1, iv: toB64(iv), ciphertext: toB64(ct) }
}

export async function openItem(
  key: CryptoKey,
  vaultId: string,
  itemId: string,
  sealed: SealedItem,
): Promise<string> {
  if (sealed.v !== 1) throw new VaultCryptoError('bad_item')
  try {
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(sealed.iv), additionalData: itemAad(vaultId, itemId) },
      key,
      fromB64(sealed.ciphertext),
    )
    return new TextDecoder().decode(pt)
  } catch {
    throw new VaultCryptoError('bad_item')
  }
}
