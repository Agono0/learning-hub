/**
 * @file index.ts
 * @description Tauri-target native-module shim rules (spec 25, PLAT-997).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The shims exist so imports resolve in the webview while any code path that would
 * actually use them fails loudly (rule 3). They are aliased for `LEARNING_HUB_TARGET=tauri` only
 * (rule 4).
 */

/** The shimmed module specifiers, exactly the set next.config.ts aliases (rule 2). */
export const SHIMMED_MODULES = [
  'better-sqlite3',
  'node:fs',
  'node:path',
  'node:module',
  'node:url',
  'node:fs/promises',
] as const
export type ShimmedModule = (typeof SHIMMED_MODULES)[number]

/** The message every shim throws; silent misbehavior is worse than a loud failure (rule 3). */
export function shimError(name: string): Error {
  return new Error(`${name} is not available in the Tauri webview`)
}

/** Aliases apply for the Tauri target only; web and Node builds get the real modules (rule 4). */
export function shimsApplyTo(target: string): boolean {
  return target === 'tauri'
}

/** The native addon import only has to resolve; constructing the stand-in throws (rule 1). */
export function constructsNativeAddon(): false {
  return false
}
