/**
 * @file index.ts
 * @description Vendored sqlite-wasm asset pipeline rules (spec 25, PLAT-998).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The package's browser build contains dynamic `new Worker(new URL(...))` paths the
 * bundler refuses, and the hub worker uses neither, so the untouched dist files serve as static
 * assets (rule 2) and are imported at runtime (rules 1-2). The wasm sits beside index.mjs and is
 * found through its own `import.meta.url` (rule 3).
 */

/** Where the vendor script copies the dist files (rule 2). */
export const VENDOR_DIR = 'public/vendor/sqlite-wasm'

/** The runtime entry, loaded as a static asset rather than bundled (rule 2). */
export const VENDOR_ENTRY = '/vendor/sqlite-wasm/index.mjs'

/** The files the vendor script copies, byte-untouched (rule 5). */
export const VENDORED_FILES = ['index.mjs', 'sqlite3.wasm', 'sqlite3-opfs-async-proxy.js'] as const

/** The absolute URL the shim imports from the current origin (rule 2). */
export function vendorEntryUrl(origin: string): string {
  return new URL(VENDOR_ENTRY, origin).href
}

/** The wasm is located next to index.mjs, never through a hardcoded path (rule 3). */
export function hardcodesWasmPath(): false {
  return false
}

/** Patching the vendored files would fork them; upgrades are a re-run of the script (rule 5). */
export function patchesVendoredFiles(): false {
  return false
}

/** The alias is Tauri-only (rule 4). */
export function vendorAppliesTo(target: string): boolean {
  return target === 'tauri'
}
