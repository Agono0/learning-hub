/**
 * The token registry: the one list of CSS custom properties a design system may
 * touch, with the type and bounds each one accepts (spec MKT-100).
 *
 * Why a registry instead of reading the stylesheet at runtime: the allowlist is
 * the security boundary. A design document is data from another person, so the
 * only properties that ever reach the DOM are the names in this file, each
 * re-serialized from a parsed value — never a string copied out of the
 * document. Keeping the list as a typed constant also lets the worker validate
 * a published design with the exact code the client uses (MKT-100 rule 6).
 *
 * Drift is the failure mode this file exists to prevent: someone adds
 * `--hub-glow` to `globals.css`, designs cannot set it, and the editor silently
 * lacks a control. `registryDrift()` is called by
 * `packages/core/tests/design-systems-registry.test.ts`, which fails CI when the
 * stylesheet and this registry disagree in either direction (MKT-100 rule 2).
 */

/** Value kinds a token can hold. The validator in `schema.ts` switches on this. */
export type TokenType =
  | 'color'
  | 'rgb-triplet'
  | 'length'
  | 'duration'
  | 'easing'
  | 'keyword'
  | 'font-ref'
  | 'shadow'
  | 'gradient'

/** Grouping the editor uses to lay its controls out (MKT-100 rule 7). */
export type TokenFamily =
  | 'surface'
  | 'accent'
  | 'neutral'
  | 'text'
  | 'status'
  | 'danger'
  | 'depth'
  | 'shape'
  | 'motion'
  | 'font'

export interface TokenSpec {
  /** Custom property name, including the leading `--`. */
  name: string
  family: TokenFamily
  type: TokenType
  /**
   * `true` = a design document may set this token in `overrides` or receive it
   * from derivation. `false` = the token exists in the stylesheet but is
   * produced by a rule, not by an author (shadows, sheens, the pressed inset):
   * MKT-103 rule 5 keeps arbitrary CSS strings out of the document entirely.
   */
  themeable: boolean
  /**
   * `true` = the property is declared in `apps/web/app/globals.css`, so the
   * drift test must find it there. `false` = the generator emits it and the app
   * reads it through `var(--token, fallback)`; the drift test only checks the
   * reverse direction for these.
   */
  definedInCss: boolean
  /** Lower bound for `length` (px) and `duration` (ms). */
  min?: number
  /** Upper bound for `length` (px) and `duration` (ms). */
  max?: number
  /** Allowed values for `keyword` / `font-ref`. */
  keywords?: readonly string[]
  /** Superseded name; designs using it still apply and the editor offers a migration. */
  deprecated?: { replacedBy: string }
  /** One line the editor shows next to the control. */
  note?: string
}

/** Easing keywords CSS accepts as-is; the generator re-serializes only these. */
export const EASING_KEYWORDS = [
  'linear',
  'ease',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'step-start',
  'step-end',
] as const

/**
 * Font reference keywords. A design names a bundled font key (see
 * `../fonts/registry.ts`); the generator turns that key into one of these
 * `var(--font-*)` references, so a document never carries a font URL or a raw
 * family string (MKT-104 rules 1-2).
 */
export const FONT_REF_KEYWORDS = [
  'var(--font-body)',
  'var(--font-heading)',
  'var(--font-serif)',
  'var(--font-mono)',
  'var(--font-arabic-naskh)',
  'var(--font-arabic-sans)',
] as const

const NEUTRAL_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

/**
 * The registry. Order is the order the editor renders controls in: surfaces,
 * accent, neutral ramp, text levels, status, danger, depth, shape, motion, font.
 */
export const HUB_TOKEN_REGISTRY: readonly TokenSpec[] = [
  // -- Surfaces (dark-mode page, panels, borders) --------------------------
  { name: '--hub-bg', family: 'surface', type: 'color', themeable: true, definedInCss: true },
  { name: '--hub-panel', family: 'surface', type: 'color', themeable: true, definedInCss: true },
  { name: '--hub-panel-2', family: 'surface', type: 'color', themeable: true, definedInCss: true },
  { name: '--hub-sunken', family: 'surface', type: 'color', themeable: true, definedInCss: true },
  { name: '--hub-border', family: 'surface', type: 'color', themeable: true, definedInCss: true },
  {
    name: '--hub-border-strong',
    family: 'surface',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },

  {
    name: '--hub-surface',
    family: 'surface',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of the neutral 100 step: the surface a card or widget sits on.',
  },
  {
    name: '--hub-surface-hover',
    family: 'surface',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of the neutral 200 step, one step up from --hub-surface.',
  },

  // -- Accent ---------------------------------------------------------------
  {
    name: '--tint',
    family: 'accent',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Drives the neutral ramp; usually the accent mid step.',
  },
  { name: '--ac-strong', family: 'accent', type: 'color', themeable: true, definedInCss: true },
  { name: '--ac-mid', family: 'accent', type: 'color', themeable: true, definedInCss: true },
  { name: '--ac-soft', family: 'accent', type: 'color', themeable: true, definedInCss: true },
  { name: '--ac-deep', family: 'accent', type: 'color', themeable: true, definedInCss: true },
  {
    name: '--ac-text',
    family: 'accent',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Accent used as text; must clear AA on the page and panel.',
  },

  {
    name: '--hub-primary',
    family: 'accent',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --ac-text: the accent a primary action is drawn in.',
  },
  {
    name: '--hub-primary-soft',
    family: 'accent',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Translucent accent wash behind a primary action; contrast is measured composited.',
  },
  {
    name: '--hub-accent',
    family: 'accent',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --ac-text for widgets that read a hub-prefixed accent.',
  },

  // -- Neutral ramp (derived from --tint) ----------------------------------
  ...NEUTRAL_STEPS.map((step): TokenSpec => ({
    name: `--n-${step}`,
    family: 'neutral',
    type: 'color',
    themeable: true,
    definedInCss: true,
  })),
  {
    name: '--n-600-ink',
    family: 'neutral',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'The 600 step darkened so text-neutral-600 clears AA on every palette.',
  },
  {
    name: '--heat-0',
    family: 'neutral',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Empty heat cell; a light well in light mode, the border in dark.',
  },

  {
    name: '--n-500-ink',
    family: 'neutral',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'The 500 step darkened so text-neutral-500 clears AA on every palette.',
  },
  {
    name: '--n-400-ink',
    family: 'neutral',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'The 400 step darkened so text-neutral-400 clears AA on every palette.',
  },

  // -- Text levels ----------------------------------------------------------
  {
    name: '--text-strong',
    family: 'text',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Headings and emphasised text.',
  },
  { name: '--text-body', family: 'text', type: 'color', themeable: true, definedInCss: true },
  { name: '--text-secondary', family: 'text', type: 'color', themeable: true, definedInCss: true },
  { name: '--text-tertiary', family: 'text', type: 'color', themeable: true, definedInCss: true },
  {
    name: '--text-faint',
    family: 'text',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Still 4.5:1; "faint" is a step, not an exemption.',
  },

  {
    name: '--text-muted',
    family: 'text',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --text-tertiary for muted labels and metadata.',
  },

  {
    name: '--text-disabled',
    family: 'text',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'The label of a disabled flat control: --text-secondary mixed 55% toward transparent, so it dims against any surface in both modes.',
  },

  // -- Status ---------------------------------------------------------------
  {
    name: '--status-success-text',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },
  {
    name: '--status-success-strong',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Fill colour; text drawn on it must clear AA.',
  },
  {
    name: '--status-warning-text',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },
  {
    name: '--status-warning-strong',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },
  {
    name: '--status-info-text',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },
  {
    name: '--status-info-strong',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },

  {
    name: '--hub-success',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --status-success-text for widgets that read a hub-prefixed status.',
  },
  {
    name: '--hub-warning',
    family: 'status',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --status-warning-text.',
  },

  // -- Danger ---------------------------------------------------------------
  {
    name: '--danger-strong',
    family: 'danger',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Fill colour (white text sits on it).',
  },
  {
    name: '--danger-text',
    family: 'danger',
    type: 'color',
    themeable: true,
    definedInCss: true,
  },
  {
    name: '--danger-soft',
    family: 'danger',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Translucent tint; contrast is measured composited over its surface.',
  },

  {
    name: '--hub-danger',
    family: 'danger',
    type: 'color',
    themeable: true,
    definedInCss: true,
    note: 'Alias of --danger-text.',
  },

  // -- Depth (shadow ink) ---------------------------------------------------
  {
    name: '--shadow-rgb',
    family: 'depth',
    type: 'rgb-triplet',
    themeable: true,
    definedInCss: true,
    note: 'Space-separated channels so shadows can be tinted per palette.',
  },
  {
    name: '--shadow-accent-rgb',
    family: 'depth',
    type: 'rgb-triplet',
    themeable: true,
    definedInCss: true,
  },

  // -- Shape and elevation --------------------------------------------------
  {
    name: '--clay-radius',
    family: 'shape',
    type: 'length',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 24,
    note: 'Card radius. Clamped so a design cannot break layout (MKT-103 rule 2).',
  },
  {
    name: '--clay-radius-sm',
    family: 'shape',
    type: 'length',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 24,
    note: 'Control radius.',
  },
  {
    name: '--clay-border',
    family: 'shape',
    type: 'length',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 4,
  },
  {
    name: '--clay-shadow',
    family: 'shape',
    type: 'shadow',
    themeable: false,
    definedInCss: true,
    note: 'Produced by the elevation rule only; designs never carry shadow strings.',
  },
  {
    name: '--clay-shadow-sm',
    family: 'shape',
    type: 'shadow',
    themeable: false,
    definedInCss: true,
  },
  {
    name: '--clay-pressed',
    family: 'shape',
    type: 'shadow',
    themeable: false,
    definedInCss: true,
  },
  {
    name: '--bento-gap',
    family: 'shape',
    type: 'length',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 32,
    note: 'Density multiplier lands here (MKT-103 rule 3).',
  },
  {
    name: '--bento-glow',
    family: 'shape',
    type: 'color',
    themeable: false,
    definedInCss: true,
    note: 'Derived from the accent so it always matches the theme.',
  },
  {
    name: '--bento-sheen',
    family: 'shape',
    type: 'gradient',
    themeable: false,
    definedInCss: true,
    note: 'Mode-specific highlight; not authorable.',
  },

  // -- Motion ---------------------------------------------------------------
  {
    name: '--duration-fast',
    family: 'motion',
    type: 'duration',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 1000,
  },
  {
    name: '--duration-base',
    family: 'motion',
    type: 'duration',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 1000,
  },
  {
    name: '--duration-slow',
    family: 'motion',
    type: 'duration',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 1000,
  },
  {
    name: '--duration-press',
    family: 'motion',
    type: 'duration',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 1000,
    note: 'Press and hover feedback; the pointer landing, so it stays short.',
  },
  {
    name: '--duration-story',
    family: 'motion',
    type: 'duration',
    themeable: true,
    definedInCss: true,
    min: 0,
    max: 1000,
    note: 'Story-surface section entrance (blueprint 4.1).',
  },
  { name: '--ease-clay', family: 'motion', type: 'easing', themeable: true, definedInCss: true },
  { name: '--ease-enter', family: 'motion', type: 'easing', themeable: true, definedInCss: true },
  { name: '--ease-move', family: 'motion', type: 'easing', themeable: true, definedInCss: true },
  { name: '--ease-drawer', family: 'motion', type: 'easing', themeable: true, definedInCss: true },
  { name: '--ease-exit', family: 'motion', type: 'easing', themeable: true, definedInCss: true },

  // -- Type ----------------------------------------------------------------
  {
    name: '--theme-display',
    family: 'font',
    type: 'font-ref',
    themeable: true,
    definedInCss: true,
    keywords: FONT_REF_KEYWORDS,
    note: 'Display face for h1/h2 (globals.css already reads it with a fallback).',
  },
  {
    name: '--theme-font-body',
    family: 'font',
    type: 'font-ref',
    themeable: true,
    definedInCss: false,
    keywords: FONT_REF_KEYWORDS,
    note: 'Body face; the app reads var(--theme-font-body, var(--font-body)).',
  },
  {
    name: '--theme-font-mono',
    family: 'font',
    type: 'font-ref',
    themeable: true,
    definedInCss: false,
    keywords: FONT_REF_KEYWORDS,
  },
  {
    name: '--theme-font-arabic',
    family: 'font',
    type: 'font-ref',
    themeable: true,
    definedInCss: false,
    keywords: FONT_REF_KEYWORDS,
    note: 'Arabic counterpart of the body face (MKT-104 rule 2).',
  },
  {
    name: '--theme-type-scale',
    family: 'font',
    type: 'keyword',
    themeable: true,
    definedInCss: false,
    keywords: ['1.125', '1.2', '1.25'],
  },
  {
    name: '--theme-body-size',
    family: 'font',
    type: 'length',
    themeable: true,
    definedInCss: false,
    min: 14,
    max: 22,
    note: 'Body size in px; headings are computed from it and the scale.',
  },
  ...[
    ['--theme-h1-size', 16, 96],
    ['--theme-h2-size', 14, 72],
    ['--theme-h3-size', 14, 56],
    ['--theme-h4-size', 14, 40],
  ].map(([name, min, max]): TokenSpec => ({
    name: name as string,
    family: 'font',
    type: 'length',
    themeable: true,
    definedInCss: false,
    min: min as number,
    max: max as number,
    note: 'Computed from the body size and the type scale; not set directly.',
  })),
]

/** Every registered name, themeable or not. */
export const HUB_TOKEN_NAMES: ReadonlySet<string> = new Set(
  HUB_TOKEN_REGISTRY.map((token) => token.name),
)

/** Names a design document may set (overrides, derivation output). */
export const THEMEABLE_TOKEN_NAMES: ReadonlySet<string> = new Set(
  HUB_TOKEN_REGISTRY.filter((token) => token.themeable).map((token) => token.name),
)

/** Lookup by name; `undefined` for an unknown property. */
export function tokenSpec(name: string): TokenSpec | undefined {
  return HUB_TOKEN_REGISTRY.find((token) => token.name === name)
}

/** True when a design may set this token. */
export function isThemeableToken(name: string): boolean {
  return THEMEABLE_TOKEN_NAMES.has(name)
}

/** Registry entries of one family, in registry order. */
export function tokensByFamily(family: TokenFamily): TokenSpec[] {
  return HUB_TOKEN_REGISTRY.filter((token) => token.family === family)
}

/**
 * Prefixes that make a custom property part of the themeable token surface.
 * Everything else in `globals.css` (`--color-*` Tailwind aliases,
 * `--transition-duration-*` aliases, the `--font-*` faces next/font injects)
 * is plumbing, not a token a design may set.
 */
export const THEMEABLE_PREFIXES = [
  '--hub-',
  '--ac-',
  '--n-',
  '--text-',
  '--status-',
  '--danger-',
  '--tint',
  '--shadow-',
  '--heat-',
  '--clay-',
  '--bento-',
  '--duration-',
  '--ease-',
  '--theme-',
] as const

/** True when a CSS custom property name belongs to the themeable surface. */
export function isThemeSurfaceProperty(name: string): boolean {
  return THEMEABLE_PREFIXES.some((prefix) => name === prefix || name.startsWith(prefix))
}

export interface RegistryDrift {
  /** Declared in `globals.css` as a theme-surface property but missing from the registry. */
  missingFromRegistry: string[]
  /** Registered with `definedInCss: true` but absent from `globals.css`. */
  missingFromCss: string[]
}

/**
 * Compare a set of custom-property names parsed from `globals.css` with the
 * registry (MKT-100 rule 2). Both directions matter: an unregistered token
 * cannot be themed, and a registered token that vanished from the stylesheet
 * would make the generator emit a dead property.
 */
export function registryDrift(cssPropertyNames: Iterable<string>): RegistryDrift {
  const cssNames = new Set(cssPropertyNames)
  const themeSurface = [...cssNames].filter(isThemeSurfaceProperty)
  return {
    missingFromRegistry: themeSurface.filter((name) => !HUB_TOKEN_NAMES.has(name)).sort(),
    missingFromCss: HUB_TOKEN_REGISTRY.filter(
      (token) => token.definedInCss && !cssNames.has(token.name),
    )
      .map((token) => token.name)
      .sort(),
  }
}

/** Deprecated registry entries with their replacement (MKT-100 rule 3). */
export function deprecatedTokens(): TokenSpec[] {
  return HUB_TOKEN_REGISTRY.filter((token) => token.deprecated !== undefined)
}

/** Follow a deprecation chain to the current name (bounded, cycle-safe). */
export function currentTokenName(name: string, limit = 8): string {
  let current = name
  for (let i = 0; i < limit; i++) {
    const spec = tokenSpec(current)
    if (!spec?.deprecated) return current
    current = spec.deprecated.replacedBy
  }
  return current
}
