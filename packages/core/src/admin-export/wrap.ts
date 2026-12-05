/**
 * Password protection for an export file (XEN-001, XEN-002).
 *
 * The scheme is the repo's own vetted one, `encryptSyncPayload`: PBKDF2-SHA256 into
 * AES-256-GCM, a fresh salt and IV per file. Nothing homebrew (XEN-001 rule 3), and no new
 * primitive to audit.
 *
 * What is NOT here on purpose:
 * - The password is never stored or logged. Only the envelope, which holds salt and kdf
 *   name, leaves this module (XEN-001 rule 9).
 * - The password has no tie to the vault key (XEN-002 rule 2). The two never meet.
 * - A wrong password and a damaged file give the same plain message (XEN-001 rule 5).
 */
import { decryptSyncPayload, encryptSyncPayload, type EncryptedSyncEnvelope } from '../sync-crypto'
import { AdminExportError } from './rules'

/** Shortest password a person may type. A generated one is far longer. */
export const MIN_EXPORT_PASSWORD_LENGTH = 10

// Letters and digits without the look-alikes (0 O 1 l I), so a password read off a screen
// and typed on a phone survives the trip.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'

/** A random password in four groups of five, drawn with rejection sampling (no modulo bias). */
export function generateExportPassword(): string {
  const out: string[] = []
  const limit = 256 - (256 % ALPHABET.length)
  while (out.length < 20) {
    const bytes = new Uint8Array(32)
    globalThis.crypto.getRandomValues(bytes)
    for (const b of bytes) {
      if (b < limit && out.length < 20) out.push(ALPHABET[b % ALPHABET.length]!)
    }
  }
  return [0, 5, 10, 15].map((i) => out.slice(i, i + 5).join('')).join('-')
}

/** The only facts about the encryption that may sit on a stored export row (XEN-001 rule 9). */
export interface EncryptionFacts {
  enabled: true
  kdf: EncryptedSyncEnvelope['kdf']
  iterations: number
  salt: string
}

/** Encrypt a finished export. Returns the envelope and the row facts. */
export async function wrapExport(
  content: string,
  password: string,
  opts: { iterations?: number } = {},
): Promise<{ envelope: EncryptedSyncEnvelope; facts: EncryptionFacts }> {
  if (password.length === 0) {
    throw new AdminExportError('password_required', 'Choose a password for this export.')
  }
  if (password.length < MIN_EXPORT_PASSWORD_LENGTH) {
    throw new AdminExportError(
      'password_too_short',
      `Use at least ${MIN_EXPORT_PASSWORD_LENGTH} characters.`,
    )
  }
  const envelope = await encryptSyncPayload(content, password, opts)
  return {
    envelope,
    facts: {
      enabled: true,
      kdf: envelope.kdf,
      iterations: envelope.iterations,
      salt: envelope.salt,
    },
  }
}

/** Open an export. Wrong password and damaged file are indistinguishable, by design. */
export async function unwrapExport(envelope: unknown, password: string): Promise<string> {
  try {
    return await decryptSyncPayload(envelope, password)
  } catch {
    throw new AdminExportError('wrong_password', 'Wrong password or damaged file.')
  }
}
