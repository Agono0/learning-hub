/**
 * @file index.ts
 * @description Hub worker DB recipe rules (spec 25, PLAT-1000).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. `initDb` cannot opt into a VFS (`DbInitOptions` never forwards the driver's `vfs`
 * option) and opfs-sahpool must be installed and registered as the default first, so the worker
 * wires the sequence by hand (rules 1-2). The recipe comment is the authority; do not simplify it
 * away (notes).
 */

/** The VFS the worker installs and registers as default (rule 2). */
export const POOL_VFS_NAME = 'opfs-sahpool'

/** The exact order the worker brings the database up in (rules 1-2). */
export const DB_RECIPE_STEPS = [
  'init-sqlite-wasm',
  'install-opfs-sahpool',
  'register-default-vfs',
  'init-db',
] as const

/** initDb cannot forward a VFS choice, which is why the recipe is manual (rule 1). */
export function initDbForwardsVfs(): false {
  return false
}

/** The pool is registered as DEFAULT, matching `initDb`'s `vfs ?? null` resolution (rule 2). */
export function registersAsDefaultVfs(): true {
  return true
}

/** Disposal is sent on pagehide so the pool's handles are released before unload (rule 3). */
export function disposeEvent(): 'pagehide' {
  return 'pagehide'
}

/** Writes through opfs-sahpool persist immediately, so a crash does not need a clean close (rule 3). */
export function requiresExplicitDisposeForDurability(): false {
  return false
}

/** The request pipeline's synthetic origin, kept off the network (rule 4). */
export function requestUrl(path: string, search = ''): string {
  return 'http://hub.local' + path + (search ? `?${search}` : '')
}

/** The worker is spawned from exactly one site (rule 5). */
export function workerSpawnSites(): 1 {
  return 1
}
