/**
 * @file secrets.ts
 * @description Secret storage and handling rules (spec 25, PLAT-263, PLAT-660, PLAT-663).
 *
 * Pure, no I/O. Secrets never appear in logs, diagnostics exports, analytics or crash reports
 * (PLAT-263 rule 2) and never ride URLs, deep links or pairing payloads (rule 3).
 */

/** The platform store for a secret (PLAT-263 rule 1). */
export type SecretStore = 'keychain' | 'keystore' | 'credential-store' | 'memory-only'

export function secretStoreFor(
  platform: 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'web',
): SecretStore {
  switch (platform) {
    case 'ios':
      return 'keychain'
    case 'android':
      return 'keystore'
    case 'web':
      return 'memory-only'
    default:
      return 'credential-store'
  }
}

/** What losing the platform store means: a named re-authentication flow, never silent loss (rule 4). */
export function secretStoreLossFlow(): 'named-reauth' {
  return 'named-reauth'
}

/** Where a secret may travel: nowhere but the store and memory (rules 2 and 3). */
export function secretAllowedIn(
  channel:
    'url' | 'deep-link' | 'log' | 'diagnostics' | 'analytics' | 'crash-report' | 'pairing-payload',
): false {
  void channel
  return false
}

/**
 * Secret-shaped-string detection for diagnostics redaction (rule 2, DISC-016): long
 * high-entropy runs, recovery-code groups and common token prefixes count as secret-shaped.
 */
const SECRET_SHAPED =
  /(\b[A-Za-z0-9+/]{32,}={0,2}\b)|(\b(?:[A-Za-z0-9]{4,5}-){2,}[A-Za-z0-9]{4,5}\b)|(\b(?:sk|pk|tok|key|whsec)_[A-Za-z0-9]{12,}\b)/

export function looksSecretShaped(text: string): boolean {
  return SECRET_SHAPED.test(text)
}

export function redactSecrets(text: string, replacement = '[redacted]'): string {
  return text.replace(new RegExp(SECRET_SHAPED, 'g'), replacement)
}

/** Clipboard auto-clear timeout for secrets, where the platform supports it (PLAT-660 rule 2, proposal). */
export const CLIPBOARD_SECRET_CLEAR_MS = 60_000

/** Universal-clipboard sync treats secrets with the same sensitive marking (PLAT-660 rule 4). */
export function universalClipboardTreatsSecrets(): 'same-marking' {
  return 'same-marking'
}

/**
 * Memory scrubbing (PLAT-663): keys zeroize on lock and free where the runtime allows (rule 1);
 * UI fields showing secrets clear on blur and lock (rule 2). The runtime's limits are documented
 * honestly (rule 4), so this returns what the caller must attempt, not a guarantee.
 */
export type ScrubEvent = 'lock' | 'free' | 'field-blur'

export function mustScrubOn(event: ScrubEvent): boolean {
  return event === 'lock' || event === 'free' || event === 'field-blur'
}
