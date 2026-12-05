/**
 * The contrast pair table and gate (spec MKT-102).
 *
 * One table is the single source for the editor badge, the publish gate on the
 * worker and the install gate on the client (MKT-102 rules 4-5, 7). Adding a
 * pair is a code change with a test, never a configuration option (rule 6).
 *
 * Two tiers, because "must" and "should" are different promises:
 *
 * - **Required** pairs are the ones this app already guarantees today for every
 *   built-in palette in both modes (verified by
 *   `packages/core/tests/design-systems-pairs.test.ts` against `globals.css`).
 *   A design that fails one cannot be applied, published or installed as active
 *   (MKT-102 rule 5).
 * - **Advisory** pairs are measured and shown in the panel but do not gate:
 *   hairline borders (1.1-2.4:1 today — deliberately subtle, and WCAG 1.4.11
 *   does not require 3:1 where other cues identify the control), white text on
 *   the status fills (dark mode paints dark text on them instead) and text on
 *   the translucent danger tint. Gating these would make every existing palette
 *   illegal, which would be a false gate rather than a stricter one.
 *
 * Ratios are always computed with `contrastRatio` from `../design-tokens`
 * (rule 7) on the *painted* colours: a translucent token is composited over its
 * surface first, because that is what the reader's eye receives.
 */
import { compositeOver, contrastRatio, parseColor, type Rgb } from './color'

/** Abstract surfaces a pair can sit on. Resolved per mode below. */
export type SurfaceRole = 'page' | 'panel' | 'panel-2' | 'sunken'

/**
 * Which concrete token backs each surface role in each mode. Light mode paints
 * on the neutral ramp (`--n-*`); dark mode paints on the `--hub-*` surfaces.
 * Keeping the mapping here means a pair never has to be written twice.
 */
export const SURFACE_TOKENS: Record<'light' | 'dark', Record<SurfaceRole, string>> = {
  light: {
    page: '--n-50',
    panel: '--n-100',
    'panel-2': '--n-200',
    sunken: '--n-200',
  },
  dark: {
    page: '--hub-bg',
    panel: '--hub-panel',
    'panel-2': '--hub-panel-2',
    sunken: '--hub-sunken',
  },
}

/** A colour reference inside a pair: a token, a surface role, or a literal. */
export type ColorRef = { token: string } | { role: SurfaceRole } | { literal: string }

export type PairKind = 'body-text' | 'large-text' | 'ui' | 'fill'

export interface ContrastPair {
  /** Stable id, used in reports, tests and the publish payload. */
  id: string
  fg: ColorRef
  bg: ColorRef
  /** Minimum ratio: 4.5 for body text and fills carrying text, 3 for large text and UI. */
  min: number
  kind: PairKind
  /** `required` gates activation and publish; `advisory` is reported only. */
  tier: 'required' | 'advisory'
  /** Why the pair exists, in the words the editor shows. */
  why: string
}

const token = (name: string): ColorRef => ({ token: name })
const role = (name: SurfaceRole): ColorRef => ({ role: name })
const literal = (value: string): ColorRef => ({ literal: value })

const WHITE = literal('#ffffff')

const TEXT_TOKENS = [
  '--text-strong',
  '--text-body',
  '--text-secondary',
  '--text-tertiary',
  '--text-faint',
] as const

const SURFACES: SurfaceRole[] = ['page', 'panel', 'panel-2', 'sunken']

/**
 * Every text level must clear 4.5:1 on every surface it can sit on. The four
 * surfaces are the page, a raised panel, a nested panel and the sunken well;
 * all of them carry body copy somewhere in the app.
 */
const TEXT_PAIRS: ContrastPair[] = TEXT_TOKENS.flatMap((fg) =>
  SURFACES.map((surface): ContrastPair => ({
    id: `${fg.replace('--text-', 'text-')}-on-${surface}`,
    fg: token(fg),
    bg: role(surface),
    min: 4.5,
    kind: 'body-text',
    tier: 'required',
    why: `${fg} is body copy; it must clear AA wherever it is painted.`,
  })),
)

/** Status and danger text on the two main surfaces. */
const STATUS_PAIRS: ContrastPair[] = (
  ['--status-success-text', '--status-warning-text', '--status-info-text', '--danger-text'] as const
).flatMap((fg) =>
  (['page', 'panel'] as SurfaceRole[]).map((surface): ContrastPair => ({
    id: `${fg.replace('--', '').replace(/-text$/, '')}-on-${surface}`,
    fg: token(fg),
    bg: role(surface),
    min: 4.5,
    kind: 'body-text',
    tier: 'required',
    why: 'Status text is read as text, so it needs the body-text threshold.',
  })),
)

/** White text on the two fills that always carry white. */
const FILL_PAIRS: ContrastPair[] = [
  {
    id: 'white-on-ac-strong',
    fg: WHITE,
    bg: token('--ac-strong'),
    min: 4.5,
    kind: 'fill',
    tier: 'required',
    why: 'Primary buttons paint white labels on --ac-strong.',
  },
  {
    id: 'white-on-danger-strong',
    fg: WHITE,
    bg: token('--danger-strong'),
    min: 4.5,
    kind: 'fill',
    tier: 'required',
    why: 'Destructive buttons paint white labels on --danger-strong.',
  },
]

/** The accent used as text (links, active nav items). */
const ACCENT_TEXT_PAIRS: ContrastPair[] = (['page', 'panel'] as SurfaceRole[]).map(
  (surface): ContrastPair => ({
    id: `accent-text-on-${surface}`,
    fg: token('--ac-text'),
    bg: role(surface),
    min: 4.5,
    kind: 'body-text',
    tier: 'required',
    why: 'Links and active labels use --ac-text on the page and on panels.',
  }),
)

/** Reported but not gating — see the module comment for why each one is advisory. */
const ADVISORY_PAIRS: ContrastPair[] = [
  ...(['page', 'panel'] as SurfaceRole[]).flatMap((surface) =>
    (['--hub-border', '--hub-border-strong'] as const).map((fg): ContrastPair => ({
      id: `${fg.replace('--', '')}-on-${surface}`,
      fg: token(fg),
      bg: role(surface),
      min: 3,
      kind: 'ui',
      tier: 'advisory',
      why: 'Borders are hairline depth cues; WCAG 1.4.11 does not require 3:1 where other cues identify the control.',
    })),
  ),
  ...(['--status-success-strong', '--status-warning-strong', '--status-info-strong'] as const).map(
    (bg): ContrastPair => ({
      id: `white-on-${bg.replace('--', '')}`,
      fg: WHITE,
      bg: token(bg),
      min: 4.5,
      kind: 'fill',
      tier: 'advisory',
      why: 'Dark mode paints the on-dark text token on these fills instead of white.',
    }),
  ),
  {
    id: 'text-strong-on-danger-soft',
    fg: token('--text-strong'),
    bg: token('--danger-soft'),
    min: 4.5,
    kind: 'body-text',
    tier: 'advisory',
    why: 'The danger tint is a wash behind an icon, not a text background.',
  },
  {
    id: 'accent-text-on-ac-soft',
    fg: token('--ac-text'),
    bg: token('--ac-soft'),
    min: 4.5,
    kind: 'body-text',
    tier: 'advisory',
    why: 'Soft accent is a selected-row wash; the row keeps its text token.',
  },
]

/** The required table: what a design must satisfy to be applied or published. */
export const REQUIRED_PAIRS: readonly ContrastPair[] = [
  ...TEXT_PAIRS,
  ...STATUS_PAIRS,
  ...ACCENT_TEXT_PAIRS,
  ...FILL_PAIRS,
]

/** Everything the panel shows, required first. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [...REQUIRED_PAIRS, ...ADVISORY_PAIRS]

export interface PairResult {
  pair: ContrastPair
  fgValue: string
  bgValue: string
  ratio: number
  pass: boolean
}

export interface ContrastReport {
  mode: 'light' | 'dark'
  results: PairResult[]
  /** Required pairs that failed — the list that blocks activation. */
  failures: PairResult[]
  /** Advisory pairs that failed — shown, never blocking. */
  advisories: PairResult[]
  pass: boolean
}

/** Resolve a reference against a token map for one mode. */
export function resolveColorRef(
  ref: ColorRef,
  tokens: Record<string, string>,
  mode: 'light' | 'dark',
): string | undefined {
  if ('literal' in ref) return ref.literal
  if ('role' in ref) return tokens[SURFACE_TOKENS[mode][ref.role]]
  return tokens[ref.token]
}

/**
 * Composite a (possibly translucent) foreground over its background, then
 * measure. Without this a 15% tint would score as if it were opaque.
 */
function ratioOf(fg: Rgb, bg: Rgb): number {
  return contrastRatio(compositeOver(fg, bg), bg)
}

/**
 * Run the gate. `tokens` is the resolved token map for one mode (derivation
 * output plus overrides), so the same function serves the editor preview, the
 * worker at publish time and the client at install time.
 */
export function contrastReport(
  tokens: Record<string, string>,
  mode: 'light' | 'dark',
  pairs: readonly ContrastPair[] = CONTRAST_PAIRS,
): ContrastReport {
  const results: PairResult[] = []
  for (const pair of pairs) {
    const fgValue = resolveColorRef(pair.fg, tokens, mode)
    const bgValue = resolveColorRef(pair.bg, tokens, mode)
    const fg = fgValue ? parseColor(fgValue) : null
    const bg = bgValue ? parseColor(bgValue) : null
    if (!fg || !bg || !fgValue || !bgValue) {
      // A missing token is a failure, never a pass: silence would let a design
      // drop a token and skip its gate.
      results.push({
        pair,
        fgValue: fgValue ?? '(missing)',
        bgValue: bgValue ?? '(missing)',
        ratio: 0,
        pass: false,
      })
      continue
    }
    const ratio = ratioOf(fg, bg)
    results.push({ pair, fgValue, bgValue, ratio, pass: ratio >= pair.min })
  }
  const failures = results.filter((result) => !result.pass && result.pair.tier === 'required')
  const advisories = results.filter((result) => !result.pass && result.pair.tier === 'advisory')
  return { mode, results, failures, advisories, pass: failures.length === 0 }
}

/** Sort worst first, which is the order the panel lists pairs in (MKT-102 acceptance 4). */
export function worstFirst(results: readonly PairResult[]): PairResult[] {
  return [...results].sort((a, b) => {
    if (a.pass !== b.pass) return a.pass ? 1 : -1
    return a.ratio - b.ratio
  })
}

/** `4.53:1` — the string the panel and the publish report use. */
export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`
}

/** Human-readable failure line, e.g. `text-faint-on-panel 3.91:1 (needs 4.5:1)`. */
export function describeFailure(result: PairResult): string {
  return `${result.pair.id} ${formatRatio(result.ratio)} (needs ${result.pair.min}:1)`
}
