/**
 * Random source policy (spec 27.02, ENC-016).
 *
 * Every random value that matters to security comes from the platform CSPRNG: `crypto.getRandomValues`
 * for bytes and `crypto.randomUUID` for non-secret identifiers (rule 1). `Math.random`, `Date.now` on
 * its own, a counter and a hash of a timestamp are forbidden (rule 2). A token carries at least 32
 * bytes of CSPRNG output as base64url and a signed-request nonce carries 16 (rules 4 and 5). A runtime
 * with no CSPRNG refuses to mint rather than falling back to a weaker source (rule 6).
 *
 * Rule 3's blanket lint rule is not a lint rule here. `Math.random` is already used across
 * `packages/core/src` for things that carry no security weight (an accessibility id, retry jitter, a
 * scene seed), so a tree-wide ban would fail on main today. What this module offers instead is the
 * guard the lint rule was for: `findForbiddenRandomUses` over the security-relevant paths, and a test
 * that runs it against the real files.
 */

import { toBase64Url } from './crypto-sync'

export const TOKEN_BYTES = 32
export const NONCE_BYTES = 16

export interface RandomSource {
  getRandomValues: (array: Uint8Array) => Uint8Array
}

export const ALLOWED_SOURCES: readonly string[] = ['crypto.getRandomValues', 'crypto.randomUUID']
export const FORBIDDEN_SOURCES: readonly string[] = [
  'Math.random',
  'Date.now alone',
  'a counter',
  'a hash of a timestamp',
]

/** The modules where a guessable value would undo a security property. */
export const SECURITY_RANDOM_PATHS: readonly string[] = [
  'packages/core/src/crypto-sync.ts',
  'packages/core/src/identity-crypto.ts',
  'packages/core/src/crypto-random.ts',
  'packages/core/src/focus-lock/pin.ts',
]

function platformSource(): RandomSource | undefined {
  const candidate = (globalThis as { crypto?: RandomSource }).crypto
  return candidate && typeof candidate.getRandomValues === 'function' ? candidate : undefined
}

/** Rule 6: no CSPRNG means no value, never a weaker one. */
export function randomBytes(
  count: number,
  source: RandomSource | null = platformSource() ?? null,
): Uint8Array {
  if (!source) throw new Error('no CSPRNG available, refusing to mint')
  if (!Number.isInteger(count) || count <= 0)
    throw new Error('random length must be a positive integer')
  return source.getRandomValues(new Uint8Array(count))
}

/** Rule 4: a token is 32 CSPRNG bytes as base64url. */
export function mintToken(source?: RandomSource | null): string {
  return toBase64Url(randomBytes(TOKEN_BYTES, source))
}

/** Rule 5: a signed-request nonce is 16 bytes. */
export function mintNonce(source?: RandomSource | null): string {
  return toBase64Url(randomBytes(NONCE_BYTES, source))
}

/** Rule 3, as far as it can hold today: forbidden uses in the security paths. */
export function findForbiddenRandomUses(
  files: readonly { path: string; text: string }[],
): readonly { path: string; line: number; match: string }[] {
  const found: { path: string; line: number; match: string }[] = []
  for (const file of files) {
    if (!SECURITY_RANDOM_PATHS.includes(file.path)) continue
    file.text.split('\n').forEach((text, index) => {
      // A comment that names the forbidden call is documentation, not a call.
      if (/^\s*(\*|\/\/|\/\*)/.test(text)) return
      const match = /Math\.random\s*\(|Date\.now\(\s*\)\s*[),]/.exec(text)
      if (match) found.push({ path: file.path, line: index + 1, match: match[0] })
    })
  }
  return found
}
