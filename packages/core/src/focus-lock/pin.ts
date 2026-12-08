/**
 * Max Focus PIN vault (pure, runtime-neutral) — M2-02.
 *
 * The PIN is the last-resort exit key for a Max Focus session (M2-01's
 * `confirmSessionExit` consumes the VERDICT, never the PIN itself). It must
 * survive app restarts and device reboots, so it is stored — but never in
 * recoverable form:
 *
 * - **KDF:** PBKDF2-HMAC-SHA256, 600,000 iterations by default (OWASP 2023
 *   guidance for SHA-256; deliberately higher than sync-crypto's envelope
 *   default because a 4–12 digit PIN has far less entropy than a passphrase —
 *   the hash is the only thing standing between a thief and the session gate).
 * - **Storage:** a `PinRecord` (see {@link pinVaultSchema}) embedded in the
 *   userSettings JSON — fresh 16-byte CSPRNG salt per record, hex-encoded
 *   fields, validated on every read so a corrupted record falls back to
 *   "no vault" instead of poisoning the exit flow.
 * - **Recovery:** a security question whose ANSWER (normalized) is hashed with
 *   its OWN salt — answering it re-enables setting a new PIN; it never reveals
 *   the old one.
 *
 * Runtime-neutral: standard Web Crypto only (`crypto.subtle` +
 * `crypto.getRandomValues`), available in Node 22+, browsers, the Windows
 * WebView2 and Android webview workers — zero dependencies, no node builtins
 * (core rule).
 */
import { asFocusLockSchema, type FocusLockIssue } from './session'

/**
 * PBKDF2-HMAC-SHA256 iterations for PIN/answer hashing (OWASP 2023+: 600k for
 * SHA-256 when the secret is low-entropy). Overridable per call for tests.
 */
export const PIN_PBKDF2_ITERATIONS = 600_000

/** PIN policy: 4–12 digits — long enough to resist guessing, short to type under pressure. */
const PIN_TEXT = /^\d{4,12}$/

type Validated<T> = { data: T } | { issues: FocusLockIssue[] }

function issue(path: (string | number)[], message: string): Validated<never> {
  return { issues: [{ path, message }] }
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

export function validatePin(raw: unknown): Validated<string> {
  if (typeof raw !== 'string') return issue([], 'Expected a string')
  if (!PIN_TEXT.test(raw)) return issue([], 'PIN must be 4–12 digits')
  return { data: raw }
}

/** The normalized security answer we actually hash (case/whitespace-insensitive). */
export function validateSecurityAnswer(raw: unknown): Validated<string> {
  if (typeof raw !== 'string') return issue([], 'Expected a string')
  const normalized = raw.trim().toLowerCase()
  if (normalized.length === 0) return issue([], 'Security answer cannot be empty')
  if (normalized.length > 200) return issue([], 'Too long: expected at most 200 characters')
  return { data: normalized }
}

export function validateSecurityQuestion(raw: unknown): Validated<string> {
  if (typeof raw !== 'string') return issue([], 'Expected a string')
  if (raw.length < 1) return issue([], 'Too small: expected at least 1 character')
  if (raw.length > 200) return issue([], 'Too long: expected at most 200 characters')
  return { data: raw }
}

export const pinSchema = asFocusLockSchema(validatePin)

/** Throwing forms, for the places that built a value from code rather than from input. */
function securityQuestionOf(raw: string | undefined): string {
  const parsed = validateSecurityQuestion(raw)
  if ('issues' in parsed) throw new Error(parsed.issues[0]?.message ?? 'Invalid security question')
  return parsed.data
}

function securityAnswerOf(raw: string | undefined): string {
  const parsed = validateSecurityAnswer(raw)
  if ('issues' in parsed) throw new Error(parsed.issues[0]?.message ?? 'Invalid security answer')
  return parsed.data
}

export const securityAnswerSchema = asFocusLockSchema(validateSecurityAnswer)

/**
 * A stored PIN vault record — embed this object in userSettings JSON
 * (`pin` column-free design: the record IS the vault; there is no plaintext
 * anywhere, and `pinSet === false` means "not configured yet").
 */
export interface PinVault {
  version: 1
  iterations: number
  salt: string
  hash: string
  question?: string
  answerHash?: string
  answerSalt?: string
}

const SALT_HEX = /^[0-9a-f]{32}$/
const HASH_HEX = /^[0-9a-f]{64}$/

/**
 * A stored vault record, checked field by field. A record that fails is the same as no vault: the
 * exit flow falls back to "not configured" rather than reading half a record.
 */
export function validatePinVault(raw: unknown): Validated<PinVault> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  if (raw.version !== 1) return issue(['version'], 'Expected the literal 1')
  const iterations = raw.iterations
  if (typeof iterations !== 'number' || !Number.isInteger(iterations) || iterations <= 0) {
    return issue(['iterations'], 'Expected a positive integer')
  }
  if (typeof raw.salt !== 'string' || !SALT_HEX.test(raw.salt)) {
    return issue(['salt'], 'salt must be 32 hex chars')
  }
  if (typeof raw.hash !== 'string' || !HASH_HEX.test(raw.hash)) {
    return issue(['hash'], 'hash must be 64 hex chars')
  }
  const out: PinVault = { version: 1, iterations, salt: raw.salt, hash: raw.hash }
  if (raw.question !== undefined) {
    const question = validateSecurityQuestion(raw.question)
    if ('issues' in question) return { issues: question.issues.map((i) => ({ ...i, path: ['question', ...i.path] })) }
    out.question = question.data
  }
  if (raw.answerHash !== undefined) {
    if (typeof raw.answerHash !== 'string' || !HASH_HEX.test(raw.answerHash)) {
      return issue(['answerHash'], 'answerHash must be 64 hex chars')
    }
    out.answerHash = raw.answerHash
  }
  if (raw.answerSalt !== undefined) {
    if (typeof raw.answerSalt !== 'string' || !SALT_HEX.test(raw.answerSalt)) {
      return issue(['answerSalt'], 'answerSalt must be 32 hex chars')
    }
    out.answerSalt = raw.answerSalt
  }
  return { data: out }
}

export const pinVaultSchema = asFocusLockSchema(validatePinVault)

/** Input for {@link createPinVault}. */
export interface CreatePinInput {
  /** 4–12 digit PIN. */
  pin: string
  /** Optional security question (shown verbatim at recovery). */
  question?: string
  /** Answer to the security question — required when `question` is set. */
  answer?: string
}

/** Throw a clear error when Web Crypto is unavailable (mirrors sync-crypto). */
function requireSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error('Web Crypto subtle API is unavailable in this runtime')
  }
  return subtle
}

/** CSPRNG bytes → hex (no base64 anywhere in the vault: hex is unambiguous). */
function randomHex(bytes: number): string {
  const buf = new ArrayBuffer(bytes)
  globalThis.crypto.getRandomValues(new Uint8Array(buf))
  return bytesToHex(new Uint8Array(buf))
}

function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(hex.length / 2)
  const out = new Uint8Array(buf)
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

/** PBKDF2-HMAC-SHA256 over `secret` with `salt` → 32 raw bytes. */
async function pbkdf2Sha256(
  secret: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const subtle = requireSubtle()
  const enc = new TextEncoder()
  const keyMaterial = await subtle.importKey('raw', enc.encode(secret), { name: 'PBKDF2' }, false, [
    'deriveBits',
  ])
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  return new Uint8Array(bits)
}

/**
 * Constant-time comparison of two byte arrays. Byte lengths are compared
 * first (hash lengths are fixed by the schema, so this leaks nothing useful);
 * content differences never short-circuit.
 */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/**
 * Create the vault record for a PIN (first use, or a replacement set after a
 * successful recovery). Every call generates a fresh salt, so two records for
 * the same PIN are never identical. With a `question`, an `answer` is
 * required and hashed under its own salt.
 */
export async function createPinVault(
  input: CreatePinInput,
  opts: { iterations?: number } = {},
): Promise<PinVault> {
  const pin = pinSchema.parse(input.pin)
  const hasQuestion = input.question !== undefined
  if (hasQuestion !== (input.answer !== undefined)) {
    throw new Error('Security question and answer must be provided together')
  }
  const iterations = opts.iterations ?? PIN_PBKDF2_ITERATIONS

  const saltHex = randomHex(16)
  const hash = await pbkdf2Sha256(pin, hexToBytes(saltHex), iterations)

  let answerHash: string | undefined
  let answerSalt: string | undefined
  if (hasQuestion) {
    const question = securityQuestionOf(input.question)
    const answer = securityAnswerOf(input.answer)
    answerSalt = randomHex(16)
    const answerBits = await pbkdf2Sha256(answer, hexToBytes(answerSalt), iterations)
    answerHash = bytesToHex(answerBits)
    return {
      version: 1,
      iterations,
      salt: saltHex,
      hash: bytesToHex(hash),
      question,
      answerHash,
      answerSalt,
    }
  }
  return { version: 1, iterations, salt: saltHex, hash: bytesToHex(hash) }
}

/**
 * Digits typed on any keyboard as ASCII digits, with everything else dropped
 * (37.02 / LOK-202). An Arabic keyboard sends U+0660..U+0669 and a Persian one
 * U+06F0..U+06F9; `\d` is ASCII-only, so a PIN typed on either used to be
 * emptied by the field's filter and could never be entered at all. The PIN
 * itself stays ASCII, because hashing compares bytes: the conversion happens
 * once, at input, and the vault never sees a localized digit.
 */
export function toAsciiDigits(input: string): string {
  let out = ''
  for (const ch of input) {
    const code = ch.codePointAt(0)!
    if (code >= 0x30 && code <= 0x39) out += ch
    else if (code >= 0x0660 && code <= 0x0669) out += String.fromCharCode(code - 0x0660 + 0x30)
    else if (code >= 0x06f0 && code <= 0x06f9) out += String.fromCharCode(code - 0x06f0 + 0x30)
  }
  return out
}

/**
 * Verify a PIN attempt against the vault record. Invalid input (wrong length,
 * wrong charset) returns `false` — guessing is cheap to reject and every
 * attempt is rate-limited at the handler layer (M2-04), not here.
 */
export async function verifyPin(vault: PinVault, pin: string): Promise<boolean> {
  // Fail CLOSED on corrupted/tampered records: a vault that no longer parses
  // can never match a freshly-derived candidate, and throwing here would turn
  // a tampered record into an unhandled rejection inside the exit flow.
  const record = pinVaultSchema.safeParse(vault)
  if (!record.success) return false
  if (!pinSchema.safeParse(pin).success) return false
  const candidate = await pbkdf2Sha256(pin, hexToBytes(record.data.salt), record.data.iterations)
  return constantTimeEqual(candidate, hexToBytes(record.data.hash))
}

/**
 * Verify a security-answer recovery attempt. The answer is normalized
 * (trim + lowercase) exactly like at creation, so "My Dog  " and "my dog"
 * match. `false` when the vault has no question configured.
 */
export async function verifySecurityAnswer(vault: PinVault, answer: string): Promise<boolean> {
  const record = pinVaultSchema.parse(vault)
  if (record.answerHash === undefined || record.answerSalt === undefined) return false
  const normalized = securityAnswerSchema.safeParse(answer)
  if (!normalized.success) return false
  const candidate = await pbkdf2Sha256(
    normalized.data,
    hexToBytes(record.answerSalt),
    record.iterations,
  )
  return constantTimeEqual(candidate, hexToBytes(record.answerHash))
}
