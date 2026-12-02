/**
 * @file index.ts
 * @description Lazy GSAP loader rules (spec 25, PLAT-986).
 *
 * Pure, no I/O. GSAP is never imported at module scope, because the Node-env integration tests
 * render components with `renderToString` and a top-level import would execute there (rule 1).
 * Callers await one cached loader inside a client effect, so gsap and ScrollTrigger load once and
 * ScrollTrigger registers once (rule 2). The loader itself checks no motion and touches no DOM;
 * callers gate with the synchronous motion gate first (rule 5).
 */

/** The one module allowed to touch gsap at runtime (rule 3). */
export function loaderModuleCount(): 1 {
  return 1
}

/** No module-scope import or plugin registration anywhere else (rule 1, acceptance 1). */
export function moduleScopeImportsAllowed(): false {
  return false
}

/** One cached load, one registration, however many callers arrive (rule 2, acceptance 2). */
export interface LoaderContract {
  cached: true
  loadsOnce: true
  registersScrollTriggerOnce: true
}

export function loaderContract(): LoaderContract {
  return { cached: true, loadsOnce: true, registersScrollTriggerOnce: true }
}

/** The loader does no DOM access and no motion check; that belongs to the caller (rule 5). */
export function loaderChecksMotion(): false {
  return false
}

/** Type-only gsap imports are fine: they erase at compile time (notes). */
export function typeOnlyImportsExecute(): false {
  return false
}

/** Code-splitting is a goal: gsap stays out of the initial chunk (rule 4). */
export function gsapInInitialChunk(): false {
  return false
}
