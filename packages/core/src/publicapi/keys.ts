/**
 * API keys (PAPI-002; spec 14.7).
 *
 * A key is `lhk_<prefix>_<secret>`. The prefix is stored in clear for lookup and display,
 * the secret only as a SHA-256 hash, so the value is shown once at creation and never again.
 * Checks here are pure: the repo supplies the stored record, the clock and the principal's
 * membership state.
 */
import { constantTimeEqual, sha256Hex, toBase64Url } from '../crypto-sync'

export interface ApiKeyRecord {
  id: string
  workspaceId: string
  principalId: string
  label: string
  prefix: string
  hash: string
  scopes: string[]
  expiresAt?: number | undefined
  lastUsedAt?: number | undefined
  lastUsedRoute?: string | undefined
  createdAt: number
  revokedAt?: number | undefined
}

export type KeyRefusal = 'malformed' | 'unknown' | 'revoked' | 'expired' | 'principal_removed'

export class ApiKeyError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiKeyError'
  }
}

export const KEY_LABEL_MAX = 80
export const KEYS_PER_WORKSPACE = 50

/** Hash of the secret part, with a fixed domain tag so it cannot collide with other hashes. */
export function hashSecret(secret: string): string {
  return sha256Hex(`api-key\n${secret}`)
}

/** Make a new key. Returns the full value (show once) and the record fields to store. */
export function generateKey(
  random: (n: number) => Uint8Array = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n)),
): { value: string; prefix: string; hash: string } {
  const prefix = toBase64Url(random(6)).replace(/[-_]/g, 'x').slice(0, 8)
  const secret = toBase64Url(random(32)).replace(/[-_]/g, 'y')
  return { value: `lhk_${prefix}_${secret}`, prefix, hash: hashSecret(secret) }
}

/** Split a presented value. Null when it does not have the key shape. */
export function parseKey(value: string): { prefix: string; secret: string } | null {
  const m = /^lhk_([A-Za-z0-9]{8})_([A-Za-z0-9]{20,})$/.exec(value.trim())
  return m ? { prefix: m[1]!, secret: m[2]! } : null
}

export function validateLabel(label: string): string {
  const t = label.trim()
  if (t === '' || [...t].length > KEY_LABEL_MAX)
    throw new ApiKeyError('key_label', `A label is 1 to ${KEY_LABEL_MAX} characters`)
  return t
}

/**
 * Decide whether a presented value is acceptable for a looked-up record. The comparison is
 * constant time. A removed principal refuses the key before it is deleted (rule 7). The
 * result never says which part failed to the CALLER of the API: the handler maps every
 * refusal to one 401 (PAPI-005 rule 5); the code is for the audit log.
 */
export function checkKey(
  presented: string,
  record: ApiKeyRecord | null,
  ctx: { now: number; principalActive: boolean },
): { ok: true } | { ok: false; refusal: KeyRefusal } {
  const parsed = parseKey(presented)
  if (!parsed) return { ok: false, refusal: 'malformed' }
  if (!record || record.prefix !== parsed.prefix) return { ok: false, refusal: 'unknown' }
  if (!constantTimeEqual(record.hash, hashSecret(parsed.secret)))
    return { ok: false, refusal: 'unknown' }
  if (record.revokedAt !== undefined) return { ok: false, refusal: 'revoked' }
  if (record.expiresAt !== undefined && record.expiresAt <= ctx.now)
    return { ok: false, refusal: 'expired' }
  if (!ctx.principalActive) return { ok: false, refusal: 'principal_removed' }
  return { ok: true }
}

/** What a read route may show: never the hash, never the value (rule 3). */
export function publicView(r: ApiKeyRecord): Omit<ApiKeyRecord, 'hash'> & { hash?: never } {
  const { hash: _hash, ...rest } = r
  return rest
}

/** An audit line for a key-authenticated write: the prefix, never the value (rule 10). */
export function auditSubject(r: Pick<ApiKeyRecord, 'prefix' | 'id'>): string {
  return `api-key:${r.prefix}`
}

/** Key creation needs an interactive session, never another key (rule 8). */
export function assertCanMint(auth: { kind: 'session' | 'key' }): void {
  if (auth.kind !== 'session')
    throw new ApiKeyError('key_session_required', 'Keys are created from a signed-in session')
}

/** Rotate: a new key plus the revocation of the old, as one plan the repo commits together. */
export function rotationPlan(
  old: ApiKeyRecord,
  now: number,
): { revoke: { id: string; revokedAt: number }; label: string; scopes: string[] } {
  return { revoke: { id: old.id, revokedAt: now }, label: old.label, scopes: old.scopes }
}
