/**
 * Seed → token derivation (spec MKT-002, MKT-101).
 *
 * An author picks eight seeds per mode (background, surface, text, accent and
 * optionally accent2/success/warning/danger); this module turns them into the
 * complete `--hub-*` token set. The rules that make the result trustworthy:
 *
 * - **Fixed order** (MKT-101 rule 2): surfaces → borders → neutral ramp → text
 *   levels → accent steps → status → danger → depth → shape → motion → type →
 *   marks → overrides. A later step may read earlier results, never the
 *   reverse, so the output never depends on object key order.
 * - **Pure and deterministic** (MKT-101 rule 3): OKLab math and hex output only.
 *   No `Date`, no `Math.random`, no locale formatting — the same document
 *   derives the same bytes on the client, on the worker and in a test.
 * - **OKLCH seeds** (MKT-101 rule 4): every seed is converted to OKLCH once and
 *   adjusted along L, so a hue change never shifts perceived lightness.
 * - **No silent correction** (MKT-101 rule 5): when seeds cannot reach the
 *   contrast table the report names the failing pair and the closest passing
 *   lightness instead of quietly changing the author's colours. `autofix()`
 *   is a separate, explicit operation that records every change it makes.
 */
import {
  clamp,
  darken,
  formatOklch,
  fromOklch,
  lightness,
  lighten,
  mix,
  parseColor,
  requireColor,
  shiftLightness,
  toHex,
  toOklch,
  toRgbTriplet,
  type Rgb,
} from './color'
import { contrastReport, worstFirst, type ContrastReport, type PairResult } from './pairs'
import {
  DERIVATION_VERSION,
  normalizeTokenValue,
  type DesignSeeds,
  type DesignSystem,
  type DesignMode,
  type TokenMap,
} from './schema'
import { tokenSpec } from './registry'
import { elevationTokens, shapeTokens } from './shape'
import { typeTokens } from './type'

/** A token map for one mode: every themeable token plus the derived-only ones. */
export type TokenSet = Record<string, string>

/** One auto-fix change, shown to the author (MKT-002.3). */
export interface Adjustment {
  mode: DesignMode
  token: string
  from: string
  to: string
  /** Which pair forced the change, e.g. `text-faint-on-panel`. */
  reason: string
}

export interface DeriveResult {
  mode: DesignMode
  tokens: TokenSet
  report: ContrastReport
  /** Auto-fix changes; empty when `autofix` is off or nothing was needed. */
  adjustments: Adjustment[]
  /** Required pairs still failing after the fix pass — seeds the author must change. */
  unfixable: PairResult[]
}

// ── Seed interpretation ─────────────────────────────────────────────────────

/** Hue angles for the status seeds when the author leaves them out. */
const STATUS_HUES = { success: 145, warning: 75, danger: 27 } as const

/** Rotate a colour's OKLCH hue, keeping lightness and chroma (MKT-101 rule 4). */
export function rotateHue(rgb: Rgb, degrees: number): Rgb {
  const { l, c, h } = toOklch(rgb)
  return fromOklch(l, c, (h + degrees + 360) % 360)
}

/** A status seed derived from the accent hue when the author omitted it. */
function statusSeedFrom(accent: Rgb, hue: number): Rgb {
  const { l, c } = toOklch(accent)
  // Keep the accent's lightness family but cap chroma: status colours must stay
  // recognisable, not neon, and an unbounded chroma would fail the fill pairs.
  return fromOklch(clamp(l, 0.45, 0.68), clamp(c, 0.05, 0.13), hue)
}

interface ResolvedSeeds {
  bg: Rgb
  surface: Rgb
  text: Rgb
  accent: Rgb
  accent2: Rgb
  success: Rgb
  warning: Rgb
  danger: Rgb
}

/** Turn stored seed strings into colours, filling the optional ones (rule 1). */
export function resolveSeeds(seeds: DesignSeeds): ResolvedSeeds {
  const accent = requireColor(seeds.accent)
  return {
    bg: requireColor(seeds.bg),
    surface: requireColor(seeds.surface),
    text: requireColor(seeds.text),
    accent,
    accent2: seeds.accent2 ? requireColor(seeds.accent2) : rotateHue(accent, 32),
    success: seeds.success
      ? requireColor(seeds.success)
      : statusSeedFrom(accent, STATUS_HUES.success),
    warning: seeds.warning
      ? requireColor(seeds.warning)
      : statusSeedFrom(accent, STATUS_HUES.warning),
    danger: seeds.danger ? requireColor(seeds.danger) : statusSeedFrom(accent, STATUS_HUES.danger),
  }
}

// ── Derivation ──────────────────────────────────────────────────────────────

/**
 * Derive the full token set for one mode. The order of the calls below *is* the
 * derivation contract (MKT-101 rule 2); do not reorder them.
 */
export function deriveTokens(doc: DesignSystem, mode: DesignMode): TokenSet {
  const seeds = resolveSeeds(doc.seeds[mode])
  const tokens: TokenSet = {}

  // 1. Surfaces. In light mode a raised panel is slightly tinted (darker than
  //    the page); in dark mode it is slightly lit. Both directions move away
  //    from the text colour, which is what "raised" means in either mode.
  const toward = (base: Rgb, other: Rgb, amount: number) => mix(other, base, amount)
  const light = mode === 'light'
  tokens['--hub-bg'] = toHex(seeds.bg)
  tokens['--hub-panel'] = toHex(
    light ? toward(seeds.bg, seeds.text, 0.04) : toward(seeds.bg, { r: 255, g: 255, b: 255 }, 0.07),
  )
  tokens['--hub-panel-2'] = toHex(
    light
      ? toward(seeds.bg, seeds.text, 0.075)
      : toward(seeds.bg, { r: 255, g: 255, b: 255 }, 0.12),
  )
  tokens['--hub-sunken'] = toHex(
    light ? toward(seeds.bg, seeds.text, 0.1) : toward(seeds.bg, { r: 0, g: 0, b: 0 }, 0.3),
  )

  // 2. Borders read as a faint version of the text colour over the panel.
  const panel = requireColor(tokens['--hub-panel'])
  tokens['--hub-border'] = toHex(toward(panel, seeds.text, 0.16))
  tokens['--hub-border-strong'] = toHex(toward(panel, seeds.text, 0.34))

  // 3. Accent steps. `--tint` drives the neutral ramp; it is the mid step so a
  //    tinted page never drifts away from the accent (globals.css does the same).
  const accent = seeds.accent
  tokens['--ac-strong'] = toHex(accent)
  tokens['--ac-mid'] = toHex(lighten(accent, 0.07))
  tokens['--ac-soft'] = toHex(mix(accent, { r: 255, g: 255, b: 255 }, 0.26))
  tokens['--ac-deep'] = toHex(mix(accent, { r: 0, g: 0, b: 0 }, 0.55))
  tokens['--tint'] = tokens['--ac-mid']
  tokens['--ac-text'] = light ? toHex(darken(accent, 0.14)) : tokens['--ac-soft']

  // 4. Neutral ramp: the same weights globals.css uses, so a derived palette
  //    lands on the same tinted greys the built-in palettes do.
  const tint = requireColor(tokens['--tint'])
  const white: Rgb = { r: 255, g: 255, b: 255 }
  const black: Rgb = { r: 0, g: 0, b: 0 }
  const ramp: Record<string, Rgb> = {
    '--n-50': mix(tint, white, 0.05),
    '--n-100': mix(tint, white, 0.09),
    '--n-200': mix(tint, white, 0.15),
    '--n-300': mix(tint, white, 0.24),
    '--n-400': mix(tint, white, 0.38),
    '--n-500': mix(tint, white, 0.52),
    '--n-600': mix(tint, black, 0.914),
    '--n-700': mix(tint, black, 0.703),
    '--n-800': mix(tint, black, 0.513),
    '--n-900': mix(tint, black, 0.366),
    '--n-950': mix(tint, black, 0.2),
  }
  ramp['--n-600-ink'] = mix(tint, black, 0.696)
  ramp['--heat-0'] = light ? mix(tint, white, 0.15) : requireColor(tokens['--hub-border'])
  for (const [name, value] of Object.entries(ramp)) tokens[name] = toHex(value)

  // 5. Text levels: the author's text seed stepped toward the page. Each step
  //    keeps hue and chroma, so a warm text colour stays warm all the way down.
  const textSteps: Array<[string, number]> = [
    ['--text-strong', 0],
    ['--text-body', 0.1],
    ['--text-secondary', 0.22],
    ['--text-tertiary', 0.34],
    ['--text-faint', 0.44],
  ]
  for (const [name, amount] of textSteps) {
    // amount = 0 keeps the author's text colour; each step mixes that colour
    // toward the page background, so the ramp stays in the same hue family.
    tokens[name] = amount === 0 ? toHex(seeds.text) : toHex(mix(seeds.text, seeds.bg, 1 - amount))
  }

  // 6. Status: a darker text step in light mode, a lighter one in dark mode, and
  //    the seed itself as the fill.
  for (const key of ['success', 'warning', 'info'] as const) {
    const seed =
      key === 'info'
        ? statusSeedFrom(accent, 210)
        : key === 'success'
          ? seeds.success
          : seeds.warning
    tokens[`--status-${key}-text`] = toHex(light ? darken(seed, 0.3) : lighten(seed, 0.2))
    tokens[`--status-${key}-strong`] = toHex(light ? darken(seed, 0.08) : seed)
  }

  // 7. Danger: the fill keeps the seed (white labels sit on it), text is the
  //    mode-appropriate step, soft is the same hue at 15% for washes.
  tokens['--danger-strong'] = toHex(seeds.danger)
  tokens['--danger-text'] = toHex(light ? darken(seeds.danger, 0.16) : lighten(seeds.danger, 0.28))
  const dangerSoft = parseColor(toHex(seeds.danger))
  tokens['--danger-soft'] = dangerSoft
    ? `rgb(${Math.round(dangerSoft.r)} ${Math.round(dangerSoft.g)} ${Math.round(dangerSoft.b)} / 0.15)`
    : toHex(seeds.danger)

  // 8. Depth: shadow ink tinted from the accent, so shadows belong to the theme.
  tokens['--shadow-rgb'] = toRgbTriplet(mix(accent, black, 0.72))
  tokens['--shadow-accent-rgb'] = toRgbTriplet(mix(accent, black, 0.45))

  // 9. Shape, elevation, motion and type tokens.
  Object.assign(tokens, shapeTokens(doc.shape, mode))
  Object.assign(tokens, elevationTokens(doc.shape.elevation, mode))
  Object.assign(tokens, motionTokens(doc.motion.style))
  Object.assign(tokens, typeTokens(doc.type))

  // 10. Marks (BLK-022): a highlight wash and the text that sits on it.
  const highlight = doc.marks?.highlight ?? toHex(mix(accent, white, 0.72))
  tokens['--mark-highlight'] = highlight
  tokens['--mark-text'] = doc.marks?.text ?? tokens['--text-strong']

  // 11. Author overrides win, but only after re-normalization: an override that
  //     reached this point unvalidated still cannot smuggle a raw string out.
  const overrides = doc.overrides?.[mode]
  if (overrides) {
    for (const [name, value] of Object.entries(overrides)) {
      const spec = tokenSpec(name)
      if (!spec || !spec.themeable) continue
      const normalized = normalizeTokenValue(value, spec)
      if (normalized.ok) tokens[name] = normalized.value
    }
  }

  return tokens
}

/** Motion tokens for a style choice (MKT-001 `motion.style`). */
export function motionTokens(style: 'none' | 'calm' | 'lively'): TokenMap {
  const easings: Record<'none' | 'calm' | 'lively', { enter: string; move: string; clay: string }> =
    {
      none: {
        enter: 'linear',
        move: 'linear',
        clay: 'linear',
      },
      calm: {
        enter: 'cubic-bezier(0.22, 1, 0.36, 1)',
        move: 'cubic-bezier(0.25, 1, 0.5, 1)',
        clay: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      lively: {
        enter: 'cubic-bezier(0.2, 1.4, 0.3, 1)',
        move: 'cubic-bezier(0.3, 1.3, 0.4, 1)',
        clay: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    }
  const durations: Record<'none' | 'calm' | 'lively', [number, number, number]> = {
    none: [0, 0, 0],
    calm: [150, 240, 400],
    lively: [110, 180, 300],
  }
  const [fast, base, slow] = durations[style]
  const easing = easings[style]
  return {
    '--duration-fast': `${fast}ms`,
    '--duration-base': `${base}ms`,
    '--duration-slow': `${slow}ms`,
    '--ease-enter': easing.enter,
    '--ease-move': easing.move,
    '--ease-clay': easing.clay,
    '--ease-drawer': easing.move,
    '--ease-exit': 'cubic-bezier(0.4, 0, 1, 1)',
  }
}

// ── Auto-fix ────────────────────────────────────────────────────────────────

/** Step size along OKLab L per iteration; small enough that the fix is gentle. */
const FIX_STEP = 0.015
const FIX_MAX_ITERATIONS = 600

/**
 * Nudge tokens along the OKLab lightness axis until every required pair passes,
 * recording each change (MKT-002.3). Only lightness moves: hue and chroma stay
 * the author's, so an auto-fixed theme still looks like the theme they designed.
 *
 * Returns the fixed map plus the list of changes. `unfixable` names the pairs
 * that no lightness move could repair (a text seed identical to its background,
 * for example) — those are reported to the author, never hidden (rule 5).
 */
export function autofixTokens(
  tokens: TokenSet,
  mode: DesignMode,
): { tokens: TokenSet; adjustments: Adjustment[]; report: ContrastReport } {
  const current: TokenSet = { ...tokens }
  const adjustments: Adjustment[] = []
  let report = contrastReport(current, mode)

  for (let i = 0; i < FIX_MAX_ITERATIONS && !report.pass; i++) {
    const worst = worstFirst(report.failures)[0]
    if (!worst) break
    const changed = nudgeForPair(current, mode, worst)
    if (!changed) break
    current[changed.token] = changed.value
    adjustments.push({
      mode,
      token: changed.token,
      from: changed.from,
      to: changed.value,
      reason: worst.pair.id,
    })
    report = contrastReport(current, mode)
  }

  return { tokens: current, adjustments, report }
}

/**
 * One repair step for the worst failing pair. Preference order: the foreground
 * text token (invisible to layout), then the surface behind it, then the fill.
 */
function nudgeForPair(
  tokens: TokenSet,
  mode: DesignMode,
  result: PairResult,
): { token: string; from: string; value: string } | null {
  const candidates: string[] = []
  if ('token' in result.pair.fg) candidates.push(result.pair.fg.token)
  if ('token' in result.pair.bg) candidates.push(result.pair.bg.token)
  if ('role' in result.pair.bg) {
    candidates.push(
      mode === 'light'
        ? ({ page: '--n-50', panel: '--n-100', 'panel-2': '--n-200', sunken: '--n-200' } as const)[
            result.pair.bg.role
          ]
        : (
            {
              page: '--hub-bg',
              panel: '--hub-panel',
              'panel-2': '--hub-panel-2',
              sunken: '--hub-sunken',
            } as const
          )[result.pair.bg.role],
    )
  }

  for (const name of candidates) {
    const raw = tokens[name]
    if (!raw) continue
    const color = parseColor(raw)
    if (!color) continue
    const bgRaw = result.bgValue
    const bg = parseColor(bgRaw)
    if (!bg) continue
    const bgL = lightness(bg)
    // Move away from the background: darken on a light background, lighten on a
    // dark one. That direction can only increase contrast against this surface.
    const direction = bgL > 0.5 ? -1 : 1
    const from = raw
    for (let step = 1; step <= 40; step++) {
      const next = shiftLightness(color, direction * FIX_STEP * step)
      const nextHex = toHex(next)
      if (nextHex === from) break // hit pure black/white: nothing left to move
      tokens[name] = nextHex
      const probe = contrastReport(tokens, mode)
      const thisPair = probe.results.find((entry) => entry.pair.id === result.pair.id)
      tokens[name] = from
      if (thisPair?.pass) return { token: name, from, value: nextHex }
    }
  }
  return null
}

// ── Public entry points ─────────────────────────────────────────────────────

/** Derive one mode, optionally running the auto-fix. */
export function deriveMode(
  doc: DesignSystem,
  mode: DesignMode,
  options: { autofix?: boolean } = {},
): DeriveResult {
  const derived = deriveTokens(doc, mode)
  if (options.autofix === false) {
    const report = contrastReport(derived, mode)
    return { mode, tokens: derived, report, adjustments: [], unfixable: report.failures }
  }
  const fixed = autofixTokens(derived, mode)
  return {
    mode,
    tokens: fixed.tokens,
    report: fixed.report,
    adjustments: fixed.adjustments,
    unfixable: fixed.report.failures,
  }
}

/** Both modes at once — what the editor preview and the gate consume. */
export function deriveDesign(
  doc: DesignSystem,
  options: { autofix?: boolean } = {},
): { light: DeriveResult; dark: DeriveResult; pass: boolean } {
  const light = deriveMode(doc, 'light', options)
  const dark = deriveMode(doc, 'dark', options)
  return { light, dark, pass: light.report.pass && dark.report.pass }
}

/**
 * Fold auto-fix changes into a document as overrides. The editor calls this
 * when the author presses "Fix automatically": the fixed values become explicit
 * overrides, so the result is visible, editable and reproducible — never a
 * silent adjustment (MKT-002.3, MKT-010 acceptance 2).
 */
export function fixDesign(doc: DesignSystem): {
  doc: DesignSystem
  adjustments: Adjustment[]
  unfixable: PairResult[]
} {
  const adjustments: Adjustment[] = []
  const unfixable: PairResult[] = []
  const overrides: Partial<Record<DesignMode, TokenMap>> = {
    light: { ...(doc.overrides?.light ?? {}) },
    dark: { ...(doc.overrides?.dark ?? {}) },
  }

  for (const mode of ['light', 'dark'] as const) {
    const derived = deriveTokens(doc, mode)
    const fixed = autofixTokens(derived, mode)
    for (const [name, value] of Object.entries(fixed.tokens)) {
      // Only persist what actually differs from the plain derivation; storing
      // every token would turn the document into a dump and freeze the theme
      // against future derivation-version upgrades.
      if (derived[name] !== value) overrides[mode]![name] = value
    }
    adjustments.push(...fixed.adjustments)
    unfixable.push(...fixed.report.failures)
  }

  return {
    doc: {
      ...doc,
      overrides: {
        light: overrides.light,
        dark: overrides.dark,
      },
      derivationVersion: DERIVATION_VERSION,
    },
    adjustments,
    unfixable,
  }
}

/**
 * The closest passing lightness for a token, for the "cannot pass" report
 * (MKT-101 rule 5). Returns `null` when no lightness of that hue passes.
 */
export function closestPassingLightness(
  tokens: TokenSet,
  mode: DesignMode,
  tokenName: string,
): { lightness: number; oklch: string } | null {
  const raw = tokens[tokenName]
  const color = raw ? parseColor(raw) : null
  if (!color) return null
  const { l, c, h } = toOklch(color)
  for (let step = 0; step <= 100; step++) {
    for (const candidate of [l - step * 0.01, l + step * 0.01]) {
      if (candidate < 0 || candidate > 1) continue
      const probe = { ...tokens, [tokenName]: toHex(fromOklch(candidate, c, h)) }
      if (contrastReport(probe, mode).pass) {
        return { lightness: candidate, oklch: formatOklch(fromOklch(candidate, c, h)) }
      }
    }
  }
  return null
}
