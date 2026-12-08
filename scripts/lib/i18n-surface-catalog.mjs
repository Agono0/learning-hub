/**
 * The surface-catalog convention: a module that sits beside the components it serves and declares
 * their words itself - `strings.ts`, `practice-studio/strings.ts`, `vault-items-copy.ts` - either as
 * a plain map or layered over the app translator with `layerCatalogs(...)`.
 *
 * Two readers share it so they cannot disagree about which files are catalogs:
 * `scripts/check-i18n-keys-used.mjs` (a key declared here is defined for the files beside it) and
 * `apps/web/tests/surface-lane-manifests.test.ts` (a key declared here belongs to the surface whose
 * manifest directory owns the module, and to no other surface).
 */
import { basename } from 'node:path'

export const SURFACE_CATALOG =
  /(?:^|[-.])copy\.(?:ts|tsx)$|(?:^|[-.])strings\.(?:ts|tsx)$|^strings\.(?:ts|tsx)$/

/** One property of a catalog object literal: `'a.b': ...`, `"a.b": ...` or `a: ...`. */
export const CATALOG_PROPERTY = /^\s*(?:'([^'\\]+)'|"([^"\\]+)"|([A-Za-z_$][\w$]*))\s*:/gm

/**
 * Is this file a surface catalog: named like one, or building a translator over catalogs it layers
 * itself? A test file is never one, because the catalog a test declares is the case it asserts on.
 */
export function isSurfaceCatalog(path, text) {
  return (
    SURFACE_CATALOG.test(basename(path)) ||
    (!/\.test\.tsx?$/.test(path) && text.includes('layerCatalogs('))
  )
}

/** The keys a surface catalog declares, filtered by the caller's key shape. */
export function surfaceCatalogKeys(text, isKey) {
  const keys = new Set()
  for (const match of text.matchAll(CATALOG_PROPERTY)) {
    const key = match[1] ?? match[2] ?? match[3]
    if (isKey(key)) keys.add(key)
  }
  return keys
}
