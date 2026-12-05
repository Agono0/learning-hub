/**
 * Public surface of the design-system layer (spec bundle 4, token and theme half).
 *
 * Modules:
 * - `registry`  the allowlisted token names, types and bounds (MKT-100)
 * - `schema`    the `lhdesign` document, its validator and its canonical form (MKT-001)
 * - `derive`    seeds to tokens, auto-fix, both modes (MKT-002, MKT-101)
 * - `pairs`     the contrast pair table and gate (MKT-102)
 * - `shape`     radius, density, elevation (MKT-103)
 * - `type`      font keys, scale, heading sizes (MKT-104)
 * - `css`       the allowlist-only CSS generator (MKT-003)
 * - `share`     file, string and link carriers (MKT-012)
 * - `builtin`   the seven palettes as documents (MKT-011)
 * - `selector`  where a design lives in the DOM and how it is reverted (MKT-105)
 * - `migrations` the version chain (MKT-001.4)
 */
export * from './color'
export * from './registry'
export * from './schema'
export * from './pairs'
export * from './derive'
export * from './shape'
export * from './type'
export * from './css'
export * from './share'
export * from './builtin'
export * from './selector'
export * from './migrations'
export { BUILTIN_PALETTES, type BuiltinPalette } from './builtin-data'
export { designScreenTokens, printSetForDesign, withPrintSet } from './print-set'
