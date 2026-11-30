/**
 * Appearance settings resolved to what the page needs (SET-021 to SET-027).
 *
 * The app never reads these six enums directly. It asks this module for a
 * `RootState`: a small set of attributes and CSS custom properties for the
 * `<html>` element. One applier component writes it, CSS reads it, and a
 * test can check every combination without a browser.
 *
 * Rules the functions enforce:
 * - "system" follows the operating system, and the OS flag is an input, so
 *   a change in the OS setting only needs a re-run with new input.
 * - An explicit choice always beats the OS in both directions: "reduce" on
 *   a machine that allows motion reduces it, and "allow" on a machine that
 *   asks for less motion lifts the component kill-switch.
 * - "allow" never lifts the caps on large motion (SET-024 rule 5): it only
 *   says components may animate. Parallax and other large movement stay off
 *   whenever the OS asks for reduced motion.
 * - Unknown values degrade to the default rather than throwing (SET-003).
 */

export const FONT_SCALES = ['small', 'default', 'large', 'xlarge'] as const
export type FontScale = (typeof FONT_SCALES)[number]

/** Percent of the root font size. The root token is multiplied, never replaced per component. */
export const FONT_SCALE_PERCENT: Record<FontScale, number> = {
  small: 90,
  default: 100,
  large: 115,
  xlarge: 130,
}

export const EDITOR_WIDTHS = ['narrow', 'default', 'wide', 'full'] as const
export type EditorWidth = (typeof EDITOR_WIDTHS)[number]

/** Max editor line width in CSS pixels. `null` means the full canvas. */
export const EDITOR_WIDTH_PX: Record<EditorWidth, number | null> = {
  narrow: 560,
  default: 720,
  wide: 960,
  full: null,
}

/** Inline padding kept even at full width so text never touches the viewport edge (SET-022 rule 5). */
export const EDITOR_MIN_INLINE_PADDING_PX = 16

export type MotionChoice = 'system' | 'reduce' | 'allow'
export type ToggleChoice = 'system' | 'on' | 'off'
export type LandingChoice = 'today' | 'planner' | 'last_visited'

export function normalizeFontScale(v: unknown): FontScale {
  return (FONT_SCALES as readonly unknown[]).includes(v) ? (v as FontScale) : 'default'
}

export function normalizeEditorWidth(v: unknown): EditorWidth {
  return (EDITOR_WIDTHS as readonly unknown[]).includes(v) ? (v as EditorWidth) : 'default'
}

export function normalizeMotionChoice(v: unknown): MotionChoice {
  return v === 'reduce' || v === 'allow' ? v : 'system'
}

export function normalizeToggleChoice(v: unknown): ToggleChoice {
  return v === 'on' || v === 'off' ? v : 'system'
}

export function normalizeLandingChoice(v: unknown): LandingChoice {
  return v === 'planner' || v === 'last_visited' ? v : 'today'
}

/** What the operating system says right now. All three come from media queries. */
export interface OsPreferences {
  prefersReducedMotion: boolean
  prefersReducedTransparency: boolean
  prefersMoreContrast: boolean
}

export const NO_OS_PREFERENCES: OsPreferences = {
  prefersReducedMotion: false,
  prefersReducedTransparency: false,
  prefersMoreContrast: false,
}

export interface MotionState {
  /** Component animations are switched off (the CSS kill-switch and `motionOK()` read this). */
  reduce: boolean
  /** Large movement (parallax, full-screen sweeps) is off. True whenever the OS asks, even when the user says "allow". */
  suppressLargeMotion: boolean
}

export function resolveMotion(choice: unknown, os: OsPreferences): MotionState {
  const c = normalizeMotionChoice(choice)
  const reduce = c === 'reduce' ? true : c === 'allow' ? false : os.prefersReducedMotion
  return { reduce, suppressLargeMotion: reduce || os.prefersReducedMotion }
}

/** True when blur and translucent surfaces should become solid. */
export function resolveReducedTransparency(choice: unknown, os: OsPreferences): boolean {
  const c = normalizeToggleChoice(choice)
  return c === 'on' ? true : c === 'off' ? false : os.prefersReducedTransparency
}

/** True when the high-contrast token variants apply. */
export function resolveIncreasedContrast(choice: unknown, os: OsPreferences): boolean {
  const c = normalizeToggleChoice(choice)
  return c === 'on' ? true : c === 'off' ? false : os.prefersMoreContrast
}

/** The raw stored values, any of which may be missing or wrong. */
export interface AppearanceInput {
  fontScale?: unknown
  editorWidth?: unknown
  reducedMotion?: unknown
  reducedTransparency?: unknown
  increasedContrast?: unknown
}

export interface RootState {
  /** Attributes for `<html>`. Each value is a short token CSS selects on. */
  attributes: Record<string, string>
  /** Custom properties for `<html>`. */
  properties: Record<string, string>
}

/** Every attribute name the applier owns, so it can clear them all on a reset. */
export const ROOT_ATTRIBUTES = [
  'data-lh-font-scale',
  'data-lh-editor-width',
  'data-lh-motion',
  'data-lh-transparency',
  'data-lh-contrast',
] as const

/** Every custom property the applier owns. */
export const ROOT_PROPERTIES = ['--lh-font-scale', '--lh-editor-max', '--lh-editor-pad'] as const

export function resolveRootState(input: AppearanceInput, os: OsPreferences): RootState {
  const scale = normalizeFontScale(input.fontScale)
  const width = normalizeEditorWidth(input.editorWidth)
  const motion = resolveMotion(input.reducedMotion, os)
  const transparent = resolveReducedTransparency(input.reducedTransparency, os)
  const contrast = resolveIncreasedContrast(input.increasedContrast, os)
  const maxPx = EDITOR_WIDTH_PX[width]
  return {
    attributes: {
      'data-lh-font-scale': scale,
      'data-lh-editor-width': width,
      'data-lh-motion': motion.reduce ? 'reduce' : 'full',
      'data-lh-transparency': transparent ? 'solid' : 'glass',
      'data-lh-contrast': contrast ? 'more' : 'normal',
    },
    properties: {
      '--lh-font-scale': String(FONT_SCALE_PERCENT[scale] / 100),
      '--lh-editor-max': maxPx === null ? 'none' : `${maxPx}px`,
      '--lh-editor-pad': `${EDITOR_MIN_INLINE_PADDING_PX}px`,
    },
  }
}

/** Which attributes and properties differ, so the applier writes only what changed. */
export function diffRootState(
  prev: RootState | null,
  next: RootState,
): { attributes: Record<string, string>; properties: Record<string, string> } {
  const pick = (a: Record<string, string>, b: Record<string, string> | undefined) =>
    Object.fromEntries(Object.entries(a).filter(([k, v]) => b?.[k] !== v))
  return {
    attributes: pick(next.attributes, prev?.attributes),
    properties: pick(next.properties, prev?.properties),
  }
}

/* ---------------------------------------------------------------------- */
/* Landing page (SET-027)                                                 */
/* ---------------------------------------------------------------------- */

export interface LandingContext {
  /** A notification deep link on cold start. It always wins (NTF-010). */
  deepLink?: string | null
  /** The last route the user was on, from device storage. */
  lastVisited?: string | null
  /** False when a stored target no longer exists or the user lost access to it. */
  isAvailable?: (path: string) => boolean
}

export const LANDING_PATHS: Record<Exclude<LandingChoice, 'last_visited'>, string> = {
  today: '/',
  planner: '/planner',
}

/** First path segments that are never a sensible place to reopen: auth, share links, the API and settings. */
const NON_RESTORABLE_ROOTS = new Set(['login', 'logout', 'auth', 'share', 's', 'api', 'settings'])

function isRestorable(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return false
  const root = path.slice(1).split(/[/?#]/)[0] ?? ''
  return !NON_RESTORABLE_ROOTS.has(root)
}

/**
 * Where the app opens. A deep link wins over everything. "Last visited" is
 * resolved now, never stored as a target, and never lands on a path that is
 * gone or that the user cannot open: it falls back to today.
 */
export function resolveLandingPath(choice: unknown, ctx: LandingContext = {}): string {
  if (ctx.deepLink && ctx.deepLink.startsWith('/') && !ctx.deepLink.startsWith('//')) {
    return ctx.deepLink
  }
  const c = normalizeLandingChoice(choice)
  if (c === 'planner') return LANDING_PATHS.planner
  if (c === 'last_visited') {
    const last = ctx.lastVisited
    if (last && isRestorable(last) && (ctx.isAvailable ? ctx.isAvailable(last) : true)) return last
  }
  return LANDING_PATHS.today
}
