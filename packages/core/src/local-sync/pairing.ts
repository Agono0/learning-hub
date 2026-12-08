/**
 * Pairing code state machine for local sync (spec 26-local-sync DISC-031/032).
 *
 * Runtime-neutral and in-memory only. Nothing here writes to disk, logs, or a network: the
 * pairing code and the derived pair secret exist solely inside a live session, and the secret
 * is revealed only when a correct code confirms the pair (DISC-031 rule 5). The code is a
 * short-lived shared secret commitment, so it is displayed once, expires after 120 seconds,
 * survives at most five wrong entries, and cannot confirm a second session.
 *
 * Rules encoded here (all enforced server-side, never only in the UI):
 * - 8 characters from an unambiguous 32-symbol alphabet, shown as XXXX-XXXX (DISC-032).
 * - 120 second expiry from the moment the code is shown.
 * - 5 wrong entries lock the session; the sixth entry never reaches comparison.
 * - A consumed code cannot confirm a second session.
 * - The pair secret comes from the platform CSPRNG and never leaves the session object until
 *   a successful confirm.
 */

/** Unambiguous alphabet: no 0/O, 1/I/L lookalikes (DISC-032). */
export const PAIRING_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Characters per pairing code. */
export const PAIRING_CODE_LENGTH = 8

/** How long a shown code stays valid, in milliseconds. */
export const PAIRING_CODE_TTL_MS = 120_000

/** Wrong entries allowed before the session locks. */
export const PAIRING_MAX_ATTEMPTS = 5

export type PairingStatus = 'awaiting_confirm' | 'confirmed' | 'failed'

export type PairingFailureReason = 'expired' | 'locked' | 'mismatch'

export interface PairingSnapshot {
  sessionId: string
  status: PairingStatus
  /** Dashed display form of the code. Present only while awaiting confirmation. */
  code: string | null
  expiresAt: number
  attemptsRemaining: number
  failure: PairingFailureReason | null
}

export type PairingOutcome =
  { type: 'confirmed'; pairSecret: string } | { type: 'failed'; reason: PairingFailureReason }

function defaultRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  const webCrypto = (globalThis as { crypto?: Crypto }).crypto
  if (!webCrypto || typeof webCrypto.getRandomValues !== 'function') {
    throw new Error('pairing: no cryptographic random source available')
  }
  webCrypto.getRandomValues(bytes)
  return bytes
}

/** Draws one code character per random byte, rejecting nothing (32 symbols divides 256 evenly). */
export function generatePairingCode(
  randomBytes: (length: number) => Uint8Array = defaultRandomBytes,
): string {
  const bytes = randomBytes(PAIRING_CODE_LENGTH)
  let code = ''
  for (let i = 0; i < PAIRING_CODE_LENGTH; i += 1) {
    code += PAIRING_CODE_ALPHABET[bytes[i]! % PAIRING_CODE_ALPHABET.length]
  }
  return code
}

/** XXXX-XXXX display form (DISC-032 rule 2). */
export function formatPairingCode(code: string): string {
  const normalized = code.toUpperCase()
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`
}

/**
 * Cleans a typed code: uppercases, drops separators and spaces. Returns null when the result
 * cannot be a pairing code, so callers count it as a wrong entry rather than throwing.
 */
export function normalizePairingCode(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[^0-9A-Z]/g, '')
  if (cleaned.length !== PAIRING_CODE_LENGTH) return null
  for (const char of cleaned) {
    if (!PAIRING_CODE_ALPHABET.includes(char)) return null
  }
  return cleaned
}

/** Length-independent comparison, so a near-miss code does not leak how many characters matched. */
function codesMatch(expected: string, candidate: string): boolean {
  if (expected.length !== candidate.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ candidate.charCodeAt(i)
  }
  return diff === 0
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : // Node without a DOM: Buffer is present in every server host that reaches this branch.
        (globalThis as { Buffer?: { from(input: Uint8Array): { toString(enc: string): string } } })
          .Buffer!.from(bytes)
          .toString('base64')
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

let sessionCounter = 0

function nextSessionId(): string {
  sessionCounter += 1
  return `pair-${Date.now().toString(36)}-${sessionCounter.toString(36)}`
}

export interface PairingSessionOptions {
  /** Current time in ms. */
  now: number
  ttlMs?: number
  /** Test seam: fixed code and random source. */
  code?: string
  randomBytes?: (length: number) => Uint8Array
}

/**
 * One pairing attempt. Create with {@link PairingSession.start}, read {@link snapshot} for the
 * UI, and call {@link confirm} with what the peer entered. The session is single-use: after a
 * confirm, a cancel, or a lockout it never accepts another entry.
 */
export class PairingSession {
  readonly sessionId: string
  readonly expiresAt: number

  private readonly code: string
  private readonly pairSecret: string
  private status: PairingStatus = 'awaiting_confirm'
  private attempts = 0
  private failure: PairingFailureReason | null = null
  private revealedSecret: string | null = null

  private constructor(
    code: string,
    pairSecret: string,
    opts: PairingSessionOptions,
    ttlMs: number,
  ) {
    this.sessionId = nextSessionId()
    this.code = code
    this.pairSecret = pairSecret
    this.expiresAt = opts.now + ttlMs
  }

  static start(opts: PairingSessionOptions): PairingSession {
    const randomBytes = opts.randomBytes ?? defaultRandomBytes
    const code = normalizePairingCode(opts.code ?? generatePairingCode(randomBytes))
    if (!code) throw new Error('pairing: invalid code')
    const pairSecret = toBase64Url(randomBytes(32))
    return new PairingSession(code, pairSecret, opts, opts.ttlMs ?? PAIRING_CODE_TTL_MS)
  }

  get isOpen(): boolean {
    return this.status === 'awaiting_confirm'
  }

  snapshot(now: number = Date.now()): PairingSnapshot {
    const expired = this.isOpen && now >= this.expiresAt
    return {
      sessionId: this.sessionId,
      status: expired ? 'failed' : this.status,
      code: this.isOpen && !expired ? formatPairingCode(this.code) : null,
      expiresAt: this.expiresAt,
      attemptsRemaining: Math.max(0, PAIRING_MAX_ATTEMPTS - this.attempts),
      failure: expired ? 'expired' : this.failure,
    }
  }

  /** The peer aborts, or the host dismisses the sheet: the code dies with the session. */
  cancel(): void {
    if (this.isOpen) {
      this.status = 'failed'
      this.failure = 'expired'
    }
  }

  /**
   * Checks an entered code. Every refusal is terminal except a plain mismatch, which keeps the
   * session open while attempts remain (DISC-032 rules 3 and 4).
   */
  confirm(input: string, now: number): PairingOutcome {
    if (this.status === 'confirmed') return { type: 'failed', reason: 'expired' }
    if (this.status === 'failed') return { type: 'failed', reason: this.failure ?? 'expired' }
    if (now >= this.expiresAt) {
      this.status = 'failed'
      this.failure = 'expired'
      return { type: 'failed', reason: 'expired' }
    }

    const candidate = normalizePairingCode(input)
    if (candidate !== null && codesMatch(this.code, candidate)) {
      this.status = 'confirmed'
      this.revealedSecret = this.pairSecret
      return { type: 'confirmed', pairSecret: this.pairSecret }
    }

    this.attempts += 1
    if (this.attempts >= PAIRING_MAX_ATTEMPTS) {
      this.status = 'failed'
      this.failure = 'locked'
      return { type: 'failed', reason: 'locked' }
    }
    return { type: 'failed', reason: 'mismatch' }
  }

  /**
   * Does this session belong to the code a guest holds? A device that was only told the code has no
   * session id to name, so the route asks each live session this question and confirms the one that
   * answers yes (#4456). The comparison is the same constant-time one `confirm` uses, and it counts
   * nothing: an entry that matches no session must not spend the attempts of a session it was not
   * aimed at. Expiry is left to `confirm`, so a code that has run out still answers "expired"
   * rather than looking like a code nobody ever showed.
   */
  matches(input: string): boolean {
    if (!this.isOpen) return false
    const candidate = normalizePairingCode(input)
    return candidate !== null && codesMatch(this.code, candidate)
  }

  /**
   * Hands the pair secret to the caller exactly once, at confirmation. Callers keep it in
   * memory for the live session and never persist or log it.
   */
  takePairSecret(): string | null {
    const secret = this.revealedSecret
    this.revealedSecret = null
    return secret
  }
}
