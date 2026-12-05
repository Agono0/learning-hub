/**
 * @file index.ts
 * @description Headless route composition guard (spec 25, PLAT-1042).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. `apps/server/src/index.ts` resolves `./routes` to `routes.ts`, not
 * `routes/index.ts`, under bundler resolution, so the split only works while `routes.ts` stays a
 * pure re-export (rule 1). A resurrection of the monolith compiles and passes every test on the
 * paths it still registers while silently dropping the rest, which is the failure this guards
 * (rule 2). Every area table must contribute, nothing may be registered twice, and the parity
 * domains must be reachable (rule 3).
 */

/** True when a file is only comments, type imports and re-exports (rule 1). */
export function isPureReExport(source: string): boolean {
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    // Re-export blocks, including the multi-line form the composer uses.
    .replace(/export\s+(?:type\s+)?\{[\s\S]*?\}\s*(?:from\s*'[^']+')?/g, '')
    .replace(/export\s+\*\s+from\s*'[^']+'/g, '')
    .replace(/import\s+type\s+[\s\S]*?from\s*'[^']+'/g, '')
    .replace(/;/g, '')
    .trim()
  // Anything left is code: a declaration, a call, an expression. A pure re-export has none.
  return stripped.length === 0
}

/** The area modules a composer imports (rule 3). */
export function importedAreaModules(composerSource: string): string[] {
  return [...composerSource.matchAll(/from '\.\/([a-z0-9-]+)'/g)].map((m) => m[1] as string)
}

/** Compose area tables: the names, the duplicates, and the areas that contributed nothing. */
export function composeRouteNames(tables: Record<string, readonly string[]>): {
  names: string[]
  duplicates: string[]
  emptyAreas: string[]
} {
  const names: string[] = []
  const duplicates: string[] = []
  const emptyAreas: string[] = []
  for (const [area, table] of Object.entries(tables)) {
    if (table.length === 0) emptyAreas.push(area)
    for (const name of table) {
      if (names.includes(name)) duplicates.push(name)
      else names.push(name)
    }
  }
  return { names, duplicates, emptyAreas }
}

/** A monolithic resurrection is a re-export file that also defines handlers (rule 2). */
export function isMonolithResurrection(source: string): boolean {
  return !isPureReExport(source) && /\b(?:function|const)\s+handle\w*/.test(source)
}
