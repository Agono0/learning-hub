/**
 * Client crash telemetry rules (spec 25, PLAT-964). Subpath entry:
 * `@learning-hub/core/platform-telemetry`.
 *
 * This is the contract the live seam in `apps/web/src/lib/telemetry.ts` imports: one endpoint, one
 * payload shape, one dedupe rule, one scrubber. Before it, the seam kept its own copy of each.
 */
export * from './platform-telemetry/index'
