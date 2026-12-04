/**
 * @file index.ts
 * @description Accessibility surface contract (spec 25, PLAT-1036).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The contract is module-level: a pinned component has to exist, export its
 * component, and be reachable through the barrel it is published from, so a rename breaks here
 * before any visual regression could be noticed (rules 1 and 5). The affordances are part of the
 * pinned surface, not visual detail (rule 4). The test reads the shipped files, so a dropped
 * export fails rather than being discovered by eye.
 */

/** Components published from `apps/web/src/ui` (the barrel). */
export const PINNED_UI_EXPORTS = ['IconButton', 'Sheet'] as const

/** Components published from `apps/web/src/components` by path. */
export const PINNED_COMPONENT_EXPORTS = ['NotificationBell', 'PermissionNudge'] as const

/** True when a barrel source exports this name, by value or as a type. */
export function barrelExports(source: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return (
    new RegExp(`export\\s+(?:type\\s+)?\\{[^}]*\\b${escaped}\\b`).test(source) ||
    new RegExp(`export\\s+(?:async\\s+)?(?:function|const|class)\\s+${escaped}\\b`).test(source)
  )
}

/** The pinned names the barrel does not expose. */
export function missingExports(source: string, names: readonly string[]): string[] {
  return names.filter((name) => !barrelExports(source, name))
}

/** Every pinned surface is declared once, so a name cannot be pinned twice under two spellings. */
export function duplicatePins(names: readonly string[]): string[] {
  const seen = new Set<string>()
  const dupes: string[] = []
  for (const n of names) {
    if (seen.has(n)) dupes.push(n)
    seen.add(n)
  }
  return dupes
}
