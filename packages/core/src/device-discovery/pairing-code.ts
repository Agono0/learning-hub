/**
 * Short pairing codes.
 *
 * A code is 7 data characters plus one checksum character, drawn from an
 * alphabet without lookalike glyphs. The checksum rejects typos before a
 * failed attempt is spent, which matters because attempts are limited and
 * each miss is recorded against the session.
 */
import { PAIRING_CODE_ALPHABET, PAIRING_CODE_LENGTH } from './types'

const BASE = PAIRING_CODE_ALPHABET.length
const DATA_LENGTH = PAIRING_CODE_LENGTH - 1
/** Bytes at or above this limit are dropped so every character stays uniform. */
const REJECTION_LIMIT = 256 - (256 % BASE)

export type RandomBytes = (length: number) => Uint8Array

function cryptoRandomBytes(length: number): Uint8Array {
  const source = globalThis.crypto
  if (!source?.getRandomValues) {
    throw new Error('WebCrypto getRandomValues unavailable in this runtime')
  }
  const bytes = new Uint8Array(length)
  source.getRandomValues(bytes)
  return bytes
}

function charIndex(char: string): number {
  return PAIRING_CODE_ALPHABET.indexOf(char)
}

/** The final character of a code: a checksum over the seven data characters. */
export function pairingCodeChecksum(body: string): string {
  let sum = 0
  for (const char of body) sum += charIndex(char)
  return PAIRING_CODE_ALPHABET.charAt(sum % BASE)
}

/**
 * Builds a fresh code. The random source is injectable so tests can pin the
 * bytes; production passes nothing and gets WebCrypto.
 */
export function generatePairingCode(random: RandomBytes = cryptoRandomBytes): string {
  let body = ''
  while (body.length < DATA_LENGTH) {
    const bytes = random(Math.max(16, (DATA_LENGTH - body.length) * 2))
    for (const byte of bytes) {
      if (byte >= REJECTION_LIMIT) continue
      body += PAIRING_CODE_ALPHABET.charAt(byte % BASE)
      if (body.length === DATA_LENGTH) break
    }
  }
  return body + pairingCodeChecksum(body)
}

/**
 * Uppercases a typed code and drops spaces and dashes. Returns null when the
 * result cannot be a code at all (wrong length or a character outside the
 * alphabet), so callers can tell "typo" from "wrong code".
 */
export function normalizePairingCode(input: string): string | null {
  const stripped = input.replace(/[\s-]+/g, '').toUpperCase()
  if (stripped.length !== PAIRING_CODE_LENGTH) return null
  for (const char of stripped) {
    if (charIndex(char) < 0) return null
  }
  return stripped
}

/** True when the code is the right shape and its checksum matches. */
export function isWellFormedPairingCode(input: string): boolean {
  const code = normalizePairingCode(input)
  if (code === null) return false
  const body = code.slice(0, DATA_LENGTH)
  return pairingCodeChecksum(body) === code.charAt(DATA_LENGTH)
}

/**
 * Compares a typed code with the expected one without leaking where they
 * first differ.
 */
export function verifyPairingCode(input: string, expected: string): boolean {
  const given = normalizePairingCode(input)
  const wanted = normalizePairingCode(expected)
  if (given === null || wanted === null) return false
  let diff = given.length ^ wanted.length
  for (let i = 0; i < given.length; i++) {
    diff |= given.charCodeAt(i) ^ wanted.charCodeAt(i)
  }
  return diff === 0
}

/** Display form: two groups of four, which is how the code is read out. */
export function formatPairingCode(code: string): string {
  const normalized = normalizePairingCode(code)
  if (normalized === null) return code.trim()
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`
}
