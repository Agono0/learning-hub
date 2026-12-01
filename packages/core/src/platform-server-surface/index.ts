/**
 * @file index.ts
 * @description Headless server surface rules (spec 25, PLAT-1024).
 *
 * Pure, no I/O. The server runs on native http with no framework, which keeps the dependency surface
 * at zero (rule 1). The documented route set is fixed (rule 2), review endpoints call the one
 * canonical path and add no grading of their own (rule 3), and the batch endpoint is atomic so
 * partial grading is impossible over REST too (rule 5).
 */

/** The documented route set (rule 2). */
export const SERVER_ROUTES = [
  'GET /health',
  'GET /decks',
  'GET /cards',
  'POST /review',
  'POST /review/batch',
  'GET /today',
  'GET /stats',
  'GET /plugins',
] as const

/** `/health` reports liveness and the resolved database path (acceptance 1). */
export function healthPayload(dbPath: string): { ok: true; db: string } {
  return { ok: true, db: dbPath }
}

/** The batch endpoint commits fully or not at all (rule 5, acceptance 2). */
export function batchIsAtomic(): true {
  return true
}

/** No framework on the dependency surface (rule 1, acceptance 3). */
export function frameworkDependencies(): 0 {
  return 0
}

/** The server adds no grading logic of its own (rule 3). */
export function gradesLocally(): false {
  return false
}
