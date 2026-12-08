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

/**
 * The platform string the toggle resolver reads for its "cannot work here" reasons. This module runs
 * in the browser and in tests, and none of the toggles it delegates is unsupported on the web today.
 */
const PLATFORM = 'web'

export const FONT_SCALES = ['small', 'default', 'large', 'xlarge'] as const
export type FontScale = (typeof FONT_SCALES)[number]

/** Percent of the root font size. The root token is multiplied, never replaced per component. */
export const FONT_SCALE_PERCENT: Record<FontScale, number> = {
  small: 90,
  default: 100,
  large: 115,
  xlarge: 130,
}

/* ---------------------------------------------------------------------- */
/* Arabic face choice (THM-004, FNT-001 rule 4)                           */
/* ---------------------------------------------------------------------- */

/**
 * The Arabic faces the user can pick between (THM-004). Both bundled faces are
 * self-hosted through next/font in app/layout.tsx, so switching never fetches
 * anything at runtime. `system` is the deliberate opt-out: it renders in
 * whatever the device has installed, which is why the UI warns that mark
 * placement differs between devices (FNT-001 rule 4).
 *
 * The choice is per device (THM-004 rule 2) and never touches the Latin faces.
 */
export const ARABIC_FACES = ['plex', 'naskh', 'system'] as const
export type ArabicFace = (typeof ARABIC_FACES)[number]

/** Plex Sans Arabic: the default, and the face the RTL rules were tuned on. */
export const DEFAULT_ARABIC_FACE: ArabicFace = 'plex'

/** The family each face resolves to. Bundled names are the next/font variables. */
export const ARABIC_FACE_FAMILY: Record<ArabicFace, string> = {
  plex: 'var(--font-arabic)',
  naskh: 'var(--font-arabic-naskh)',
  system: 'system-ui',
}

/**
 * Leading per face, taken from the face's own metrics (THM-004 rule 3). Naskh
 * sets taller ascenders and deeper descenders than Plex Sans Arabic, so its
 * harakat need more room; the device stack is unknown, so it gets slack rather
 * than a guess. `body` is paragraph leading, `heading` the display one.
 */
export const ARABIC_FACE_LEADING: Record<ArabicFace, { body: number; heading: number }> = {
  plex: { body: 1.75, heading: 1.35 },
  naskh: { body: 2.0, heading: 1.5 },
  system: { body: 1.85, heading: 1.45 },
}

export function normalizeArabicFace(v: unknown): ArabicFace {
  return (ARABIC_FACES as readonly unknown[]).includes(v) ? (v as ArabicFace) : DEFAULT_ARABIC_FACE
}

/**
 * The sample the Arabic font picker previews (THM-004 rule 1). It carries
 * harakat, a shadda and all three tanween forms on purpose: those are the marks
 * that clip when the leading is wrong, so a bad setting fails visibly in the
 * preview instead of quietly in a lesson.
 */
export const ARABIC_PREVIEW_SAMPLE = 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، عَلِيمٌ حَكِيمٌ، كِتَابًا مُبِينًا، فِي رَحْمَةٍ وَهُدًى'

/** The preview renders at 150% text size, the size THM-004's acceptance names. */
export const ARABIC_PREVIEW_SCALE = 1.5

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

import { resolveTypography } from './typography'
import { TOGGLE_SPECS, resolveToggle, type Toggle } from '../a11y/settings'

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

/**
 * The two vocabularies, mapped once.
 *
 * `a11y/settings.ts` (spec 16.01 A11-002, A11-004) owns the resolution order this module used to
 * implement a second time: the explicit value, then the OS signal, then the product default. Its
 * toggles speak booleans; this module's stored choices are words ("reduce"/"allow", "on"/"off", or
 * "system" for "nobody said"). The words are what sits on people's devices, so they stay exactly as
 * they are and the translation happens here rather than in a migration.
 */
function toggleSpec(id: Toggle, fallback: boolean) {
  const spec = TOGGLE_SPECS.find((s) => s.id === id)
  if (spec === undefined) throw new Error(`no toggle spec for ${id}`)
  // The product default stays this module's. The two engines were written for different screens,
  // and sharing the order must not quietly move a default from one screen to the other.
  return { ...spec, fallback }
}

/** `true`/`false` from a word choice, or `null` for "the OS decides". */
function stated(choice: unknown, on: string, off: string): boolean | null {
  return choice === on ? true : choice === off ? false : null
}

export function resolveMotion(choice: unknown, os: OsPreferences): MotionState {
  const c = normalizeMotionChoice(choice)
  const reduce = resolveToggle({
    spec: toggleSpec('motion', false),
    stored: stated(c, 'reduce', 'allow'),
    signal: os.prefersReducedMotion,
    platform: PLATFORM,
  }).value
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
  return resolveToggle({
    spec: toggleSpec('contrast', false),
    stored: stated(c, 'on', 'off'),
    signal: os.prefersMoreContrast,
    platform: PLATFORM,
  }).value
}

/**
 * Captions. There is no caption preference media query on any browser this app runs in, so the
 * `system` state has nothing to read and lands on the product default; `on` and `off` are the
 * user's own word. That is why the settings row disables `system` and says so (#5906).
 */
export function resolveCaptions(choice: unknown): boolean {
  // No browser this app runs in has a caption media query, so there is no signal to pass: the
  // resolver falls through to the default, which is this module's `false`.
  return resolveToggle({
    spec: toggleSpec('captions', false),
    stored: stated(normalizeToggleChoice(choice), 'on', 'off'),
    signal: null,
    platform: PLATFORM,
  }).value
}

/** Screen-reader hints are a stored preference with no OS signal: on unless the reader turns it off. */
export function resolveSrHints(value: unknown): boolean {
  // No OS signal exists for this one: the reader's own word, else the default.
  return resolveToggle({
    spec: toggleSpec('srHints', true),
    stored:
      value === true || value === 'true' || value === 'on'
        ? true
        : value === false || value === 'false' || value === 'off'
          ? false
          : null,
    signal: null,
    platform: PLATFORM,
  }).value
}

/** The raw stored values, any of which may be missing or wrong. */
export interface AppearanceInput {
  fontScale?: unknown
  /** Arabic face choice (THM-004). Device-scoped, so it never syncs. */
  arabicFace?: unknown
  editorWidth?: unknown
  reducedMotion?: unknown
  reducedTransparency?: unknown
  increasedContrast?: unknown
  /** Captions default for media that carries speech (#5906). */
  captions?: unknown
  /** Whether extra screen-reader hint wording is shown (#5906). */
  srHints?: unknown
  /** Reading typography and the text floor (`settings/typography.ts`). */
  readingLeading?: unknown
  readingMeasure?: unknown
  readingAlign?: unknown
  letterSpacing?: unknown
  paragraphSpacing?: unknown
  hyphenation?: unknown
  minTextFloorPx?: unknown
  imageDimming?: unknown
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
  'data-lh-arabic-face',
  'data-lh-editor-width',
  'data-lh-motion',
  'data-lh-transparency',
  'data-lh-contrast',
  'data-lh-captions',
  'data-lh-sr-hints',
] as const

/** Every custom property the applier owns. */
export const ROOT_PROPERTIES = [
  '--lh-font-scale',
  '--lh-editor-max',
  '--lh-editor-pad',
  '--lh-arabic-face',
  '--lh-arabic-leading',
  '--lh-arabic-heading',
  '--lh-reading-leading',
  '--lh-reading-measure',
  '--lh-reading-align',
  '--lh-letter-spacing',
  '--lh-para-spacing',
  '--lh-hyphens',
  '--lh-min-font-size',
  '--lh-image-dim',
] as const

export function resolveRootState(input: AppearanceInput, os: OsPreferences): RootState {
  const scale = normalizeFontScale(input.fontScale)
  const arabicFace = normalizeArabicFace(input.arabicFace)
  const arabicLeading = ARABIC_FACE_LEADING[arabicFace]
  const width = normalizeEditorWidth(input.editorWidth)
  const motion = resolveMotion(input.reducedMotion, os)
  const transparent = resolveReducedTransparency(input.reducedTransparency, os)
  const contrast = resolveIncreasedContrast(input.increasedContrast, os)
  const maxPx = EDITOR_WIDTH_PX[width]
  return {
    attributes: {
      'data-lh-font-scale': scale,
      'data-lh-arabic-face': arabicFace,
      'data-lh-editor-width': width,
      'data-lh-motion': motion.reduce ? 'reduce' : 'full',
      'data-lh-transparency': transparent ? 'solid' : 'glass',
      'data-lh-contrast': contrast ? 'more' : 'normal',
      'data-lh-captions': resolveCaptions(input.captions) ? 'on' : 'off',
      'data-lh-sr-hints': resolveSrHints(input.srHints) ? 'on' : 'off',
    },
    properties: {
      '--lh-font-scale': String(FONT_SCALE_PERCENT[scale] / 100),
      '--lh-editor-max': maxPx === null ? 'none' : `${maxPx}px`,
      '--lh-editor-pad': `${EDITOR_MIN_INLINE_PADDING_PX}px`,
      '--lh-arabic-face': ARABIC_FACE_FAMILY[arabicFace],
      '--lh-arabic-leading': String(arabicLeading.body),
      '--lh-arabic-heading': String(arabicLeading.heading),
      // Reading typography: the values the study rows write, resolved in one place so the applier
      // writes them and a reset clears them (`ROOT_PROPERTIES`).
      ...resolveTypography(input),
      // Reading images in a dark theme: a bright photo on a dark page is the one thing a reader
      // asks to turn down. 'off' is 1, so a fresh install paints the image as it is.
      '--lh-image-dim':
        input.imageDimming === 'strong' ? '0.7' : input.imageDimming === 'soft' ? '0.85' : '1',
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
