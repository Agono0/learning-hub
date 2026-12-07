/**
 * Link index pipeline (spec KNW-240 to KNW-248).
 *
 * Lives in `link-index/` rather than the spec's `src/index/`: `src/index.ts` is
 * the package barrel and the package `./*` export map resolves `src/index` to
 * that file, so a folder of the same name would shadow it.
 */
export * from './storage'
export * from './parse'
export * from './build'
export * from './incremental'
export * from './state'
export * from './recovery'
export * from './access'
export * from './local'
export * from './resolve'
export * from './schedule'
export * from '../diagnostics/bundle'
export * from './diagnostics-a11y'
