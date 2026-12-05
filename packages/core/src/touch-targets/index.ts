/**
 * The touch-target floors this app's own controls have to meet.
 *
 * Two numbers and nothing else. 44px is the coarse-pointer target the kit primitives grow to, and
 * the floor a hand-written control has to reach; 24px is WCAG 2.2 SC 2.5.8 (AA), below which a
 * control is a defect rather than a preference. The device report shows both, because they are
 * rules this app's own screens are held to.
 *
 * The analyzer that reads a source file and reports controls below these lives beside the only thing
 * that consumes it, `scripts/touch-targets-rules.ts`. It is a lint rule over source text, not
 * product code, and it sat here until it was the one module in this package whose only caller was a
 * gate script - a reader surface it could never have, because a component cannot call a source
 * parser on itself.
 */

/** The coarse-pointer target: what a hand-written control must grow to, not only what the kit does. */
export const COARSE_TARGET_PX = 44

/** WCAG 2.2 SC 2.5.8 (AA) minimum target size. */
export const WCAG_MIN_TARGET_PX = 24
