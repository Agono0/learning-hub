/**
 * AS-BUILT (MKT-600, MKT-601): print token set and document surface tokens.
 *
 * Owner modules reused, not forked:
 * - design-tokens/index.ts owns OKLab conversion (srgbToOklab/oklabToSrgb), colour
 *   parsing (parseColor) and contrastRatio; derivation below calls them directly.
 * - designer/print-layout.ts owns pagination, page breaks and print plans in pixels;
 *   this file owns no page geometry in pixels, only millimetre paper surfaces.
 *
 * Not re-exported from design-tokens/index.ts on purpose (same shape as
 * block-appearance.ts): print.ts imports from index.ts, so a re-export would
 * create a cycle. Consumers import from design-tokens/print.
 */
import { contrastRatio, oklabToSrgb, parseColor, srgbToOklab, type OkLab, type Rgb } from './index'

/** Closed print role list (MKT-600 rule 1). Themes may not add roles. */
export const PRINT_ROLES = [
  'print.text',
  'print.muted',
  'print.rule',
  'print.accent',
  'print.surface',
  'print.code-bg',
] as const
export type PrintRole = (typeof PRINT_ROLES)[number]
export type PrintSet = Record<PrintRole, string>

/** Screen token keys a print role derives from, in order of preference. */
const SCREEN_SOURCES: Record<PrintRole, readonly string[]> = {
  'print.text': ['text', 'foreground', 'fg'],
  'print.muted': ['muted', 'text-muted', 'subtle'],
  'print.rule': ['rule', 'border', 'line'],
  'print.accent': ['accent', 'primary', 'brand'],
  'print.surface': ['surface', 'background', 'bg'],
  'print.code-bg': ['code-bg', 'code', 'code-background'],
}

/** Lightness clamp per role in OKLab (0 to 1). Roles without an entry keep their own. */
const LIGHTNESS_RANGE: Partial<Record<PrintRole, readonly [number, number]>> = {
  'print.text': [0.2, 0.3],
  'print.muted': [0.45, 0.55],
}

/** Roles that must not sit darker than paper tints, so they stay light on white. */
const CEILING: Partial<Record<PrintRole, number>> = {
  'print.rule': 0.96,
  'print.code-bg': 0.96,
}

/** Roles whose pair with print.surface must reach AA 4.5:1 (MKT-600 rule 3). */
const AA_ROLES: readonly PrintRole[] = [
  'print.text',
  'print.muted',
  'print.accent',
  'print.code-bg',
]

export const PRINT_MIN_CONTRAST = 4.5
export const PRINT_DARKEN_STEP = 0.02
export const PRINT_MAX_STEPS = 40
export const ACCENT_MAX_HUE_SHIFT = 10

export const NEUTRAL_PRINT_SET: PrintSet = {
  'print.text': '#1a1a1a',
  'print.muted': '#5c5c5c',
  'print.rule': '#c8c8c8',
  'print.accent': '#2f5bd0',
  'print.surface': '#ffffff',
  'print.code-bg': '#f2f2f2',
}

const WHITE: Rgb = { r: 255, g: 255, b: 255, a: 1 }

function toHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function hueDegrees([, a, b]: OkLab): number {
  const deg = (Math.atan2(b, a) * 180) / Math.PI
  return deg < 0 ? deg + 360 : deg
}

/** Rotate a candidate back toward the original hue when it drifted past the cap. */
function limitHueShift(original: OkLab, candidate: OkLab, maxDeg = ACCENT_MAX_HUE_SHIFT): OkLab {
  const from = hueDegrees(original)
  const to = hueDegrees(candidate)
  let delta = to - from
  while (delta > 180) delta -= 360
  while (delta < -180) delta += 360
  if (Math.abs(delta) <= maxDeg) return candidate
  const chroma = Math.hypot(candidate[1], candidate[2])
  const target = ((from + Math.sign(delta) * maxDeg) * Math.PI) / 180
  return [candidate[0], Math.cos(target) * chroma, Math.sin(target) * chroma]
}

export interface PrintDerivation {
  /** Stored print set (MKT-600 rule 6: computed at install, not at print time). */
  print: PrintSet
  /** Darkening steps applied per role to reach AA (rule 3). */
  steps: Record<PrintRole, number>
  /** Hue movement per role in degrees, after capping (rule 4). */
  hueShift: Record<PrintRole, number>
  /** Roles that could not be resolved from the theme and fell back to neutral. */
  fallbacks: PrintRole[]
}

function resolveSource(
  screen: Record<string, string>,
  role: PrintRole,
  vars: Record<string, string>,
): Rgb | null {
  for (const key of SCREEN_SOURCES[role]) {
    const raw = screen[key]
    if (!raw) continue
    const parsed = parseColor(raw, vars)
    if (parsed) return parsed
  }
  return null
}

/**
 * Derive the print set from a theme's screen tokens (MKT-600 rules 2 to 4).
 * Hue is kept, lightness is clamped into the print range, then any text pair that
 * misses 4.5:1 on print.surface is darkened one step at a time until it passes.
 */
export function derivePrintSet(
  screen: Record<string, string>,
  vars: Record<string, string> = {},
): PrintDerivation {
  const fallbacks: PrintRole[] = []
  const surfaceRgb = resolveSource(screen, 'print.surface', vars) ?? WHITE
  const surfaceLab = srgbToOklab(surfaceRgb)
  const surfaceLabPinned: OkLab = [Math.max(surfaceLab[0], 0.97), surfaceLab[1], surfaceLab[2]]
  const surface = oklabToSrgb(surfaceLabPinned)

  const print = {} as PrintSet
  const steps = {} as Record<PrintRole, number>
  const hueShift = {} as Record<PrintRole, number>

  for (const role of PRINT_ROLES) {
    const source = resolveSource(screen, role, vars)
    if (!source) {
      fallbacks.push(role)
      print[role] = role === 'print.surface' ? toHex(surface) : NEUTRAL_PRINT_SET[role]
      steps[role] = 0
      hueShift[role] = 0
      continue
    }
    const original = srgbToOklab(source)
    let lab: OkLab = [original[0], original[1], original[2]]
    const range = LIGHTNESS_RANGE[role]
    if (range) lab = [clamp(lab[0], range[0], range[1]), lab[1], lab[2]]
    const ceiling = CEILING[role]
    if (ceiling !== undefined) lab = [Math.min(lab[0], ceiling), lab[1], lab[2]]
    if (role === 'print.surface') lab = surfaceLabPinned
    if (role === 'print.accent') lab = limitHueShift(original, lab)

    let count = 0
    if (AA_ROLES.includes(role)) {
      let candidate = oklabToSrgb(lab)
      while (contrastRatio(candidate, surface) < PRINT_MIN_CONTRAST && count < PRINT_MAX_STEPS) {
        lab = [Math.max(0, lab[0] - PRINT_DARKEN_STEP), lab[1], lab[2]]
        if (role === 'print.accent') lab = limitHueShift(original, lab)
        candidate = oklabToSrgb(lab)
        count += 1
      }
      print[role] = toHex(candidate)
    } else {
      print[role] = toHex(oklabToSrgb(lab))
    }
    steps[role] = count
    hueShift[role] = Math.abs(((hueDegrees(lab) - hueDegrees(original) + 540) % 360) - 180)
  }

  print['print.surface'] = toHex(surface)
  return { print, steps, hueShift, fallbacks }
}

export type PrintSetCheck =
  { ok: true; print: PrintSet } | { ok: false; unknown: string[]; missing: PrintRole[] }

/** Rule 1: the role list is closed; unknown keys are rejected, not ignored. */
export function validatePrintSet(raw: Record<string, unknown>): PrintSetCheck {
  const allowed = new Set<string>(PRINT_ROLES)
  const unknown = Object.keys(raw).filter((key) => !allowed.has(key))
  const missing = PRINT_ROLES.filter((role) => typeof raw[role] !== 'string')
  if (unknown.length || missing.length) return { ok: false, unknown, missing }
  const print = {} as PrintSet
  for (const role of PRINT_ROLES) print[role] = raw[role] as string
  return { ok: true, print }
}

export interface ThemePrintState {
  print?: Partial<PrintSet>
  printVersion?: number
}

export interface ResolvedPrintSet {
  print: PrintSet
  inherited: boolean
  /** Text the export dialog shows when the theme carries no print set (rule 5). */
  note: string | null
  printVersion: number
}

export const PRINT_INHERIT_NOTE =
  'This theme has no print set of its own, so the neutral print set is used for export.'

/** Rule 5: a theme with no print set inherits neutral and says so. */
export function resolvePrintSet(state: ThemePrintState | undefined): ResolvedPrintSet {
  const raw = state?.print
  const check = raw ? validatePrintSet(raw as Record<string, unknown>) : null
  if (!check || !check.ok) {
    return {
      print: { ...NEUTRAL_PRINT_SET },
      inherited: true,
      note: PRINT_INHERIT_NOTE,
      printVersion: state?.printVersion ?? 0,
    }
  }
  return {
    print: check.print,
    inherited: false,
    note: null,
    printVersion: state?.printVersion ?? 0,
  }
}

export interface PrintVersionBump {
  print: PrintSet
  printVersion: number
  changed: boolean
  steps: Record<PrintRole, number>
}

/** Rule 7: a theme update recomputes the print set and bumps printVersion when it moved. */
export function bumpPrintVersion(
  previous: ThemePrintState | undefined,
  next: PrintDerivation,
): PrintVersionBump {
  const current = previous?.print
  const changed =
    !current ||
    PRINT_ROLES.some((role) => (current[role] ?? NEUTRAL_PRINT_SET[role]) !== next.print[role])
  const printVersion = changed ? (previous?.printVersion ?? 0) + 1 : (previous?.printVersion ?? 0)
  return { print: next.print, printVersion, changed, steps: next.steps }
}

/* ------------------------------------------------------------------ *
 * MKT-601 document surface tokens
 * ------------------------------------------------------------------ */

export const PAGE_SIZES = {
  A4: { widthMm: 210, heightMm: 297 },
  Letter: { widthMm: 215.9, heightMm: 279.4 },
} as const
export type PageSize = keyof typeof PAGE_SIZES

export const PAGE_MARGINS_MM = { narrow: 15, normal: 20, wide: 30 } as const
export type PageMargin = keyof typeof PAGE_MARGINS_MM

export type PageOrientation = 'portrait' | 'landscape'

/** Rule 6: print line height is fixed and not themable. */
export const PRINT_LINE_HEIGHT = 1.4
/** Rule 3: table rules use print.rule at 0.5 pt, never zebra striping in print. */
export const TABLE_RULE_PT = 0.5
export const TABLE_ZEBRA_PRINT = false
/** Rule 2: heading ratio and caps. */
export const HEADING_RATIO = 1.2
export const HEADING_MAX_SCALE = 1.6
export const MIN_BODY_PT = 10

function roundMm(value: number): number {
  return Math.round(value * 10) / 10
}

export interface PageGeometry {
  pageSize: PageSize
  orientation: PageOrientation
  margin: PageMargin
  marginMm: number
  widthMm: number
  heightMm: number
  contentWidthMm: number
  contentHeightMm: number
}

/** Rule 1 and 4: page size, orientation and margins in millimetres. */
export function pageGeometry(input: {
  pageSize: PageSize
  margin: PageMargin
  orientation?: PageOrientation
}): PageGeometry {
  const size = PAGE_SIZES[input.pageSize]
  const orientation = input.orientation ?? 'portrait'
  const shortSide = Math.min(size.widthMm, size.heightMm)
  const longSide = Math.max(size.widthMm, size.heightMm)
  const widthMm = orientation === 'landscape' ? longSide : shortSide
  const heightMm = orientation === 'landscape' ? shortSide : longSide
  const marginMm = PAGE_MARGINS_MM[input.margin]
  return {
    pageSize: input.pageSize,
    orientation,
    margin: input.margin,
    marginMm: roundMm(marginMm),
    widthMm: roundMm(widthMm),
    heightMm: roundMm(heightMm),
    contentWidthMm: roundMm(widthMm - marginMm * 2),
    contentHeightMm: roundMm(heightMm - marginMm * 2),
  }
}

export interface DocumentTypography {
  bodyPt: number
  lineHeight: number
  headings: Record<1 | 2 | 3 | 4, number>
}

/** Rule 2: heading scale 1.0 to 1.6, ratio 1.2, body never below 10 pt. */
export function documentTypography(basePt = 11): DocumentTypography {
  const bodyPt = Math.max(MIN_BODY_PT, basePt)
  const headings = {} as Record<1 | 2 | 3 | 4, number>
  for (const level of [1, 2, 3, 4] as const) {
    const scale = Math.min(HEADING_RATIO ** (level - 1), HEADING_MAX_SCALE)
    headings[level] = Math.round(bodyPt * scale * 10) / 10
  }
  return { bodyPt, lineHeight: PRINT_LINE_HEIGHT, headings }
}

export interface DocumentSection {
  id: string
  hasWideTable?: boolean
}

/**
 * Rule 5: a section with a wide table switches to landscape on its own; the rest of
 * the document keeps its orientation.
 */
export function sectionOrientations(
  sections: DocumentSection[],
  base: PageOrientation = 'portrait',
): Record<string, PageOrientation> {
  const out: Record<string, PageOrientation> = {}
  for (const section of sections) out[section.id] = section.hasWideTable ? 'landscape' : base
  return out
}

export interface DocumentSurface {
  page: PageGeometry
  typography: DocumentTypography
  tableRulePt: number
  zebraStriping: boolean
  lineHeight: number
}

/** Rule 7: the surface is applied at export; the on-screen document is untouched. */
export function documentSurface(input: {
  pageSize: PageSize
  margin: PageMargin
  orientation?: PageOrientation
  basePt?: number
}): DocumentSurface {
  return {
    page: pageGeometry(input),
    typography: documentTypography(input.basePt),
    tableRulePt: TABLE_RULE_PT,
    zebraStriping: TABLE_ZEBRA_PRINT,
    lineHeight: PRINT_LINE_HEIGHT,
  }
}

/** Print rules are direction neutral; Arabic documents share the set (MKT-600 note). */
export function printDirection(): 'rtl-neutral' {
  return 'rtl-neutral'
}

/* ------------------------------------------------------------------ *
 * MKT-605 fonts available for print
 * ------------------------------------------------------------------ */

export interface PrintFontStackSpec {
  /** Closed family list; the fallback order is this order (rule 5). */
  families: readonly string[]
  /** Rule 2: a theme picks the stack and a regular/bold pair, nothing else. */
  weights: readonly [400, 700]
  coversArabic: boolean
}

/** Rule 1 and 4: one Latin, one Arabic (covering Latin too) and one monospace stack. */
export const PRINT_FONT_STACKS = {
  latin: { families: ['Inter', 'Source Sans 3'], weights: [400, 700], coversArabic: false },
  arabic: {
    families: ['Noto Naskh Arabic', 'Inter', 'Source Sans 3'],
    weights: [400, 700],
    coversArabic: true,
  },
  mono: { families: ['JetBrains Mono', 'Inter'], weights: [400, 700], coversArabic: false },
} as const satisfies Record<string, PrintFontStackSpec>

export type PrintFontStack = keyof typeof PRINT_FONT_STACKS
export const PRINT_FONT_STACK_NAMES = Object.keys(PRINT_FONT_STACKS) as PrintFontStack[]
export const PRINT_FONT_WEIGHTS = [400, 700] as const
/** Rule 6: nothing is fetched at export time; all print fonts ship with the app. */
export const PRINT_FONTS_FETCHED_AT_EXPORT = false

export interface PrintFontChoice {
  stack: PrintFontStack
  weights: readonly [number, number]
}

export type PrintFontCheck =
  | { ok: true; choice: PrintFontChoice }
  | { ok: false; code: 'unknown-stack' | 'unknown-family' | 'bad-weights'; offending: string[] }

/**
 * Rules 2 and 3: install validation. A theme names a stack and a weight pair; any
 * font family outside the closed list fails install with the offending name.
 */
export function validatePrintFonts(raw: Record<string, unknown>): PrintFontCheck {
  const stack = raw.stack
  if (typeof stack !== 'string' || !PRINT_FONT_STACK_NAMES.includes(stack as PrintFontStack)) {
    return { ok: false, code: 'unknown-stack', offending: [String(stack)] }
  }
  const spec = PRINT_FONT_STACKS[stack as PrintFontStack]
  const families = raw.families
  if (families !== undefined) {
    if (!Array.isArray(families))
      return { ok: false, code: 'unknown-family', offending: [String(families)] }
    const allowed = new Set<string>(spec.families)
    const offending = families.map(String).filter((family) => !allowed.has(family))
    if (offending.length > 0) return { ok: false, code: 'unknown-family', offending }
  }
  const weights = raw.weights
  if (weights !== undefined) {
    if (
      !Array.isArray(weights) ||
      weights.length !== 2 ||
      weights.some((weight) => !PRINT_FONT_WEIGHTS.includes(weight as 400 | 700))
    ) {
      return { ok: false, code: 'bad-weights', offending: [String(weights)] }
    }
  }
  return { ok: true, choice: { stack: stack as PrintFontStack, weights: [400, 700] } }
}

/** Rule 4: RTL documents default to the Arabic stack, which also covers Latin. */
export function defaultPrintStack(direction: 'ltr' | 'rtl'): PrintFontStack {
  return direction === 'rtl' ? 'arabic' : 'latin'
}

export interface PrintFallbackReport {
  /** Stack order, which is the fallback order. */
  order: readonly string[]
  fallbackCount: number
}

/** Rule 5: a missing glyph falls through the stack and the export reports the count. */
export function fallbackReport(
  stack: PrintFontStack,
  missingGlyphsByFamily: Record<string, number>,
): PrintFallbackReport {
  const order = PRINT_FONT_STACKS[stack].families
  let fallbackCount = 0
  order.forEach((family, index) => {
    if (index === 0) return
    fallbackCount += missingGlyphsByFamily[family] ?? 0
  })
  return { order, fallbackCount }
}
