/**
 * @learning-hub/core/capture — thin public entry point.
 *
 * The named export is deliberate: a barrel that only re-exports with `export *` provides no name a
 * caller can be said to import, so a reader of `@learning-hub/core/capture` had no path the caller
 * gate could follow to this file. The intake source list is a real value the `/ingest` hub renders.
 */
export * from './capture/index'
export { CAPTURE_INTAKE_SOURCES, type CaptureIntakeSource } from './capture/index'
