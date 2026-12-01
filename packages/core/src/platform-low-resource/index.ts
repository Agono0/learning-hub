/**
 * @file index.ts
 * @description Low-resource device rules (spec 25, PLAT-506..513, PLAT-770..777).
 *
 * Pure, no I/O. The app targets 2 GB RAM devices without functional loss (PLAT-506 rule 1),
 * memory warnings shed caches before the OS kills the app (PLAT-507 rule 1), and shedding
 * never drops unsaved user input (PLAT-771 rule 3).
 */

/** RAM floor proposal (PLAT-506 rule 1). */
export const RAM_FLOOR_GB = 2

/** Large files stream instead of loading whole on low-memory devices (PLAT-506 rule 3). */
export function largeFileLoading(lowMemory: boolean): 'stream' | 'whole' {
  return lowMemory ? 'stream' : 'whole'
}

/**
 * Degradation ladder (PLAT-771 rule 1): caches first, then background work, then
 * non-essential UI.
 */
export const SHED_LADDER = ['caches', 'background-work', 'non-essential-ui'] as const
export type ShedTier = (typeof SHED_LADDER)[number]

export function shedAtLevel(level: 1 | 2 | 3): readonly ShedTier[] {
  return SHED_LADDER.slice(0, level)
}

export function shedDropsUnsavedInput(): false {
  return false
}

/** Editor responsiveness is the first priority; sync and indexing yield (PLAT-508 rule 2). */
export const PRESSURE_PRIORITY = ['editor', 'sync', 'indexing'] as const

/** Sustained critical pressure shows a one-time restart suggestion (PLAT-508 rule 3). */
export function restartNoticeAllowed(alreadyShown: boolean): boolean {
  return !alreadyShown
}

/** The app never disables OS compression or swap (PLAT-509 rule 2). */
export function disablesOsCompression(): false {
  return false
}

/** Non-essential prefetching stops under 1 GB free (PLAT-511 rule 3, proposal). */
export const PREFETCH_STOP_FREE_BYTES = 1024 * 1024 * 1024

export function prefetchAllowed(freeBytes: number): boolean {
  return freeBytes >= PREFETCH_STOP_FREE_BYTES
}

/** Cache ceilings scale with free space (PLAT-772 rule 2, proposal max 5 percent). */
export const CACHE_FREE_SPACE_CAP_RATIO = 0.05

export function cacheCeilingBytes(freeBytes: number): number {
  return Math.floor(freeBytes * CACHE_FREE_SPACE_CAP_RATIO)
}

/** Thermal-constrained devices lengthen background intervals and simplify animation (PLAT-512). */
export function backgroundIntervalMultiplier(thermalConstrained: boolean): number {
  return thermalConstrained ? 2 : 1
}

/** Software rendering keeps full functionality; only smoothness degrades (PLAT-513 rule 2). */
export function softwareRenderingFunctionalLoss(): false {
  return false
}

/** A kill never loses acknowledged data; relaunch restores the last safe state (PLAT-770). */
export function killLosesAcknowledgedData(): false {
  return false
}

/** Device class derives from measured signals, not model lists (PLAT-776 rule 1). */
export const DEVICE_CLASS_SIGNALS = ['ram', 'cores', 'storage'] as const

export function deviceClassFromModelList(): false {
  return false
}

/** Users can override the device class in developer settings (PLAT-776 rule 3). */
export function deviceClassOverrideAllowed(): true {
  return true
}

/** The web app checkpoints aggressively; a killed tab restores without data loss (PLAT-510). */
export function tabKillLosesData(): false {
  return false
}

/** Long operations show progress instead of appearing hung (PLAT-773 rule 3). */
export function longOperationUi(): 'progress' {
  return 'progress'
}
