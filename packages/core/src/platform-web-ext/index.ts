/**
 * @file index.ts
 * @description Web, PWA, extension and CLI rules (spec 25, PLAT-080..086, PLAT-100..105).
 *
 * Pure, no I/O. Install prompts are never forced (PLAT-080 rule 3); the service worker
 * never caches authenticated personal data beyond the session (PLAT-081 rule 5); the
 * extension never records browsing history (PLAT-101 rule 4).
 */

/** Manifest constants (PLAT-080 rule 1). */
export const PWA_MANIFEST = {
  name: 'Learning HUB',
  display: 'standalone',
  background: '#0a0a0b',
  theme: '#4f46e5',
  iconSizes: [192, 512],
} as const

/** The app shows its own install affordance at most once per device (PLAT-080 rule 3). */
export function installAffordanceMaxPerDevice(): 1 {
  return 1
}

/** Service worker registers in production only; dev never registers (PLAT-081 rule 1). */
export function swRegisters(dev: boolean): boolean {
  return !dev
}

/** A new worker version offers a reload toast instead of silently running stale code (PLAT-081 rule 4). */
export function swUpdateSurface(): 'reload-toast' {
  return 'reload-toast'
}

export function swCachesAuthenticatedData(): false {
  return false
}

/** Network-needing actions queue or fail with a clear offline state, never a generic error (PLAT-082 rule 3). */
export function offlineActionOutcome(): 'queue-or-clear-offline-state' {
  return 'queue-or-clear-offline-state'
}

/** Push subscriptions are device-local credentials; they never sync or export (PLAT-083 rule 4). */
export function pushSubscriptionSyncs(): false {
  return false
}

/** Unsubscribe removes both the server record and the browser subscription (PLAT-083 rule 5). */
export function unsubscribeRemoves(): readonly ['server-record', 'browser-subscription'] {
  return ['server-record', 'browser-subscription']
}

/** Focus presentation failures never block a session; no wake lock outside one (PLAT-084). */
export function focusPresentationBlocksSession(): false {
  return false
}

export function wakeLockOutsideSession(): false {
  return false
}

/** Session-only mode shows a persistent banner with the persistence path (PLAT-085 rule 4). */
export function sessionOnlyBanner(): 'persistent-with-persistence-path' {
  return 'persistent-with-persistence-path'
}

/** Clipboard writes of secrets clear after a timeout where the platform allows (PLAT-086 rule 1). */
export const SECRET_CLIPBOARD_CLEAR_MS = 60_000

/** The File System Access API is progressive enhancement only, never required (PLAT-086 rule 4). */
export function fileSystemAccessRequired(): false {
  return false
}

/** Blocking uses declarativeNetRequest, not content-script scraping (PLAT-100 rule 3). */
export function extensionBlockingMechanism(): 'declarative-net-request' {
  return 'declarative-net-request'
}

/** Unpaired, the extension shows the pairing state, not a broken gate (PLAT-100 rule 4). */
export function unpairedExtensionState(): 'pairing-state' {
  return 'pairing-state'
}

/** The extension never records browsing history; decisions use the current navigation only (PLAT-101 rule 4). */
export function extensionRecordsHistory(): false {
  return false
}

/** Session rules clear fully at session end; no stale rules (PLAT-101 rule 3). */
export function staleRulesAfterSessionEnd(): false {
  return false
}

/** The blocked page never shames (PLAT-101 rule 2). */
export function blockedPageShames(): false {
  return false
}

/**
 * Unreachable shell: defined passive mode, no new blocks, existing rules expire by alarm
 * (PLAT-102 rule 4). Never trap the user.
 */
export function unreachableShellMode(): 'passive-no-new-blocks' {
  return 'passive-no-new-blocks'
}

/** An extension update mid-session re-syncs state from the shell before enforcing (PLAT-102 rule 3). */
export function midSessionUpdateEnforcesBeforeSync(): false {
  return false
}

/** Store uploads come from CI artifacts, not local builds (PLAT-103 rule 3). */
export function storeUploadSource(): 'ci-artifacts' {
  return 'ci-artifacts'
}

/** The CLI reads and writes the same local database as the app; it never forks the data model (PLAT-104 rule 2). */
export function cliForksDataModel(): false {
  return false
}
