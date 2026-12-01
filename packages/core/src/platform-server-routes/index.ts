/**
 * @file index.ts
 * @description Routes composition root rules (spec 25, PLAT-1025).
 *
 * Pure, no I/O. After the TD-11 split the composition root is a pure re-export, because resolving
 * `./routes` from the entry binds to `routes.ts` over `routes/index.ts`, so handler logic added here
 * would silently shadow the area modules (rule 3). The public surface stays stable for the entry and
 * the parity tests (rule 2).
 */

/** The public surface the composition root re-exports (rule 2). */
export const PUBLIC_ROUTE_EXPORTS = ['dispatch', 'prototypeExemplarRouteJson', 'routes'] as const

/** A module that is re-exports only: no function bodies, no statements beyond exports. */
export function isPureReExport(source: string): boolean {
  const withoutComments = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  return withoutComments.every(
    (line) => line.startsWith('export ') && !line.includes('=>') && !line.includes('function '),
  )
}

/** Handler logic in this file would shadow the split (rule 3, acceptance 3). */
export function mayHoldHandlerLogic(): false {
  return false
}
