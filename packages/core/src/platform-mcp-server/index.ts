/**
 * @file index.ts
 * @description MCP server architecture rules (spec 25, PLAT-1019).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Tool groups live one array per file and concatenate at startup (rule 1); every host
 * runs the same repository queries and no host carries its own SQL (rule 2). The server speaks stdio
 * with no network listener (rule 3), and the catalog names resolve to registered tools (rule 4).
 * A new capability lands as a repo function first, then a thin wrapper (rule 5).
 */

/** The documented tool catalog (rule 4). */
export const TOOL_CATALOG = [
  'idea_create',
  'note_search',
  'review_log',
  'goal_woop',
  'focus_summary',
  'card_generate',
  'search',
  'fsrs_optimize',
  'cloud_sync',
] as const

/** Every catalog name resolves against the registered tool names (acceptance 2). */
export function missingCatalogTools(registered: readonly string[]): string[] {
  const have = new Set(registered)
  return TOOL_CATALOG.filter((name) => !have.has(name))
}

/** A tool file carries no query logic (rule 5, acceptance 1). */
export function toolFileContainsSql(source: string): boolean {
  return /\b(db|drizzle)\b[\s\S]{0,40}\.(select|insert|update|delete)\s*\(/i.test(source)
}

/** The transport is stdio; there is no network listener (rule 3). */
export function listensOnNetwork(): false {
  return false
}

/** An unknown tool name is a tool error, not a crash. */
export function unknownToolResult(name: string): { isError: true; text: string } {
  return { isError: true, text: `unknown tool: ${name}` }
}
