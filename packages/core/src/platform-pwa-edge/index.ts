/**
 * @file index.ts
 * @description PWA edge rules (spec 25, PLAT-674..681).
 *
 * Pure, no I/O. Install prompts wait for meaningful engagement and stay dismissible
 * (PLAT-674); post-eviction state never pretends data is present (PLAT-676 rule 3);
 * periodic background sync is enhancement only, never assumed (PLAT-681 rule 3).
 */

/** Install prompts appear only after the third visit and stay dismissed for 90 days (PLAT-674, proposals). */
export const INSTALL_PROMPT_MIN_VISITS = 3
export const INSTALL_PROMPT_DISMISS_DAYS = 90

export function installPromptAllowed(
  visits: number,
  dismissedDaysAgo: number | null,
  installed: boolean,
): boolean {
  if (installed) return false
  if (dismissedDaysAgo !== null && dismissedDaysAgo < INSTALL_PROMPT_DISMISS_DAYS) return false
  return visits >= INSTALL_PROMPT_MIN_VISITS
}

/** The prompt never blocks content (PLAT-674 rule 3). */
export function installPromptBlocksContent(): false {
  return false
}

/** Features needing network show an unavailable state, never forever spinners (PLAT-675 rule 3). */
export function offlineNetworkFeature(): 'unavailable-state' {
  return 'unavailable-state'
}

/** The offline page is localized (PLAT-675 rule 4). */
export function offlinePageLocalized(): true {
  return true
}

/** Post-eviction, the vault state re-derives honestly; nothing pretends data is present (PLAT-676 rule 3). */
export function postEvictionPretendsData(): false {
  return false
}

/** Eviction recovery requires re-authentication and re-sync (PLAT-676 rule 2). */
export function evictionRecovery(): readonly ['re-authenticate', 're-sync'] {
  return ['re-authenticate', 're-sync']
}

/** New workers activate on next navigation; no forced reload mid-edit (PLAT-677 rule 1). */
export function forcedReloadMidEdit(): false {
  return false
}

/** Critical updates offer an update-now prompt with state preservation (PLAT-677 rule 2). */
export function criticalUpdateSurface(): 'update-now-prompt' {
  return 'update-now-prompt'
}

/** Out-of-scope links open in tabs; the manifest scope governs (PLAT-678 rule 4). */
export function outOfScopeLinkTarget(): 'browser-tab' {
  return 'browser-tab'
}

/** Window controls overlay is progressive enhancement, never required (PLAT-679 rule 4). */
export function windowControlsOverlayRequired(): false {
  return false
}

/** Server-side deletion follows account flows, not PWA uninstall (PLAT-680 rule 3). */
export function uninstallDeletesServerData(): false {
  return false
}

/** Periodic background sync is enhancement only (PLAT-681 rule 3). */
export function periodicSyncAssumed(): false {
  return false
}

/** Unsupported browsers sync on next open with an honest indicator (PLAT-681 rule 2). */
export function noBackgroundSyncFallback(): 'sync-on-next-open' {
  return 'sync-on-next-open'
}
