/**
 * Motion inside a designed surface (DSG-303).
 *
 * Motion is a closed set of tokens, not free-form durations: a layout picks `calm`, `quick` or
 * `none`, and nothing may author more than 400 ms. When the user prefers reduced motion every
 * token resolves to zero and the final state is on first paint, parallax is switched off entirely
 * rather than shortened, and hover lift becomes a border change so the affordance survives.
 *
 * AS-BUILT: `apps/web/src/lib/useReducedMotion.ts` already reports the preference; this module owns
 * what the surface does with it.
 */

export type MotionTokenName = 'calm' | 'quick' | 'none'

export interface MotionToken {
  durationMs: number
  easing: string
}

export const MOTION_TOKENS: Record<MotionTokenName, MotionToken> = {
  calm: { durationMs: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  quick: { durationMs: 160, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  none: { durationMs: 0, easing: 'linear' },
}

export const MOTION_TOKEN_NAMES: readonly MotionTokenName[] = ['calm', 'quick', 'none']

/** A layout cannot author a duration above this, whatever the token says (rule 1). */
export const MAX_AUTHORED_MS = 400

export interface ResolvedMotion {
  durationMs: number
  easing: string
  /** Scroll-linked reveals and parallax: disabled outright under reduced motion (rule 3). */
  parallax: boolean
  /** True when the final state must be painted directly, with no transition at all (rule 2). */
  paintFinalState: boolean
}

export function isMotionToken(value: unknown): value is MotionTokenName {
  return typeof value === 'string' && (MOTION_TOKEN_NAMES as readonly string[]).includes(value)
}

/** An unknown or missing token resolves to `calm`; a layout never stores an arbitrary duration. */
export function normalizeMotionToken(value: unknown): MotionTokenName {
  return isMotionToken(value) ? value : 'calm'
}

/** Resolve a token for the current motion preference. */
export function resolveMotion(token: unknown, options: { reducedMotion: boolean }): ResolvedMotion {
  const name = normalizeMotionToken(token)
  const base = MOTION_TOKENS[name]
  if (options.reducedMotion || name === 'none') {
    return { durationMs: 0, easing: 'linear', parallax: false, paintFinalState: true }
  }
  return {
    durationMs: Math.min(base.durationMs, MAX_AUTHORED_MS),
    easing: base.easing,
    parallax: true,
    paintFinalState: false,
  }
}

/** Clamp an authored duration; anything above the ceiling is refused, not silently shortened. */
export function clampAuthoredMs(ms: number): number {
  if (!Number.isFinite(ms) || ms < 0) return 0
  if (ms > MAX_AUTHORED_MS)
    throw new RangeError(`authored motion ${ms}ms exceeds ${MAX_AUTHORED_MS}ms`)
  return ms
}

export interface HoverAffordance {
  transform: string
  border: string
  background: string
}

/** Hover lift under reduced motion: the lift becomes a border and background change (rule 4). */
export function hoverAffordance(options: { reducedMotion: boolean }): HoverAffordance {
  return options.reducedMotion
    ? {
        transform: 'none',
        border: '1px solid currentColor',
        background: 'color-mix(in oklab, currentColor 8%, transparent)',
      }
    : { transform: 'translateY(-2px)', border: '1px solid transparent', background: 'transparent' }
}

/** Slide-in enters from the reading side: left in LTR, right in RTL (Arabic and RTL note). */
export function slideInOffset(direction: 'ltr' | 'rtl'): string {
  return direction === 'rtl' ? '24px' : '-24px'
}

export interface AnimatedWidget {
  id: string
  animated: boolean
  /** Attribute the static path reads, e.g. `data-state="complete"`. */
  staticStateAttribute?: string
}

/**
 * Every animated widget must expose a static state the reduced-motion path can read (rule 6).
 * Returns the ids that fail, so a test can assert the list is empty.
 */
export function widgetsMissingStaticState(widgets: readonly AnimatedWidget[]): string[] {
  return widgets.filter((w) => w.animated && !w.staticStateAttribute).map((w) => w.id)
}
