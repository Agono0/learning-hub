/**
 * @file index.ts
 * @description Filesystem edge rules (spec 25, PLAT-642..649).
 *
 * Pure, no I/O. The app never makes itself the default handler silently (PLAT-642 rule 1);
 * two items differing only by case conflict visibly, never silently overwrite
 * (PLAT-646 rule 2); the app never takes exclusive locks on user files (PLAT-649 rule 2).
 */

/** Default-app changes happen through the OS UI via deep link (PLAT-642 rule 2). */
export function selfAssignsDefault(): false {
  return false
}

export function defaultChangeRoute(): 'os-settings-deep-link' {
  return 'os-settings-deep-link'
}

/** Watcher events debounce and coalesce (PLAT-643 rule 1, proposal). */
export const WATCHER_DEBOUNCE_MS = 250

/** Events caused by the app's own writes are recognized and ignored (PLAT-643 rule 2). */
export function ownWriteEventsIgnored(): true {
  return true
}

/** Watcher overflow triggers a full rescan (PLAT-643 rule 3). */
export function watcherOverflowAction(): 'full-rescan' {
  return 'full-rescan'
}

/** Symlinks resolve to targets for identity; loops stop by canonicalization (PLAT-644). */
export function symlinkIdentity(): 'resolved-target' {
  return 'resolved-target'
}

export function linkLoopHandling(): 'canonicalize-and-stop' {
  return 'canonicalize-and-stop'
}

/** Sync transfers content, not links (PLAT-644 rule 4). */
export function syncedLinkArrivesAs(): 'content' {
  return 'content'
}

/** Storage normalization is NFC; invalid-for-receiver names transform deterministically and visibly (PLAT-645). */
export function storageNormalization(): 'nfc' {
  return 'nfc'
}

/** Windows reserved names rejected or escaped at write (PLAT-645 rule 2). */
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i

export function filenameWritableOnWindows(name: string): boolean {
  const base = name.replace(/[. ]+$/, '')
  return base.length > 0 && !WINDOWS_RESERVED.test(name) && !/[. ]$/.test(name)
}

/** Case-insensitive collision detection; case-only renames work atomically (PLAT-646). */
export function namesCollide(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

export function caseOnlyConflictResolves(): 'visible-conflict' {
  return 'visible-conflict'
}

/** Vaults on network or removable drives are unsupported with a relocation offer (PLAT-647). */
export function networkDriveVault(): 'unsupported-warn-and-relocate' {
  return 'unsupported-warn-and-relocate'
}

/** Imports copy fully before indexing; partial-copy reads never occur (PLAT-647 rule 2). */
export function importReadsPartialCopy(): false {
  return false
}

/** Hydration is per file on demand, never mass (PLAT-648 rule 2). */
export function massHydration(): false {
  return false
}

/** Hydration failures surface as file-unavailable, not corruption (PLAT-648 rule 4). */
export function hydrationFailureSurface(): 'file-unavailable' {
  return 'file-unavailable'
}

/** No exclusive locks on user files (PLAT-649 rule 2). */
export function exclusiveFileLocks(): false {
  return false
}
