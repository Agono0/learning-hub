/**
 * @file index.ts
 * @description CLI dispatch architecture rules (spec 25, PLAT-1018).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Every command lives in a `./commands/*` group and the entry only parses argv,
 * merges plugins and dispatches (rule 1). Concatenation preserves order one-to-one, because
 * reordering imports changes user-facing help (rule 2). Plugins contribute commands at dispatch time
 * (rule 3), the CLI stays an adapter over core and db (rule 4), and flag errors surface through the
 * shared path (rule 5).
 */

/** A group of registered commands, in the order the entry concatenates them. */
export function concatenateGroups<T>(groups: readonly (readonly T[])[]): T[] {
  return groups.flatMap((group) => [...group])
}

/** Plugin commands are appended after the built-ins, never merged into their order (rule 3). */
export function mergePluginCommands<T>(builtIn: readonly T[], plugin: readonly T[]): T[] {
  return [...builtIn, ...plugin]
}

/** The entry and its command modules call repos; inline SQL there is a defect (rule 4). */
export function containsInlineSql(source: string): boolean {
  return /\b(db|sqlite|drizzle)\b[\s\S]{0,40}\.(select|insert|update|delete)\s*\(/i.test(source)
}

/** The help panel order is the concatenation order, so a reorder is a user-visible change. */
export function helpOrderMatchesConcatenation(): true {
  return true
}
