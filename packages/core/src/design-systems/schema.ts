/**
 * The design-system document (`lhdesign` v1) and its validator (spec MKT-001).
 *
 * A design system is *data*: seeds, an allowlisted token override map, type,
 * shape and motion choices. It is never CSS text, never a URL, never a script.
 * The validator is therefore the security boundary, and it has three jobs:
 *
 * 1. **Shape.** Unknown top-level keys, unknown token names, unknown font keys
 *    and out-of-range numbers are rejected with the path that failed, so an
 *    import dialog can point at the exact field (MKT-001 acceptance 1).
 * 2. **Values.** Every value is parsed and re-serialized from its parsed form.
 *    Anything that could break out of a declaration — `;`, `}`, `/*`, `url(`,
 *    `expression(`, `@import` — is rejected before it is parsed (MKT-001
 *    acceptance 2). The CSS generator only ever prints parsed values, so a
 *    hostile string cannot reach the DOM even if it slipped past a validator.
 * 3. **Bounds.** 32 KB per document, bounded string lengths, bounded lists.
 *    The marketplace stores the same document, so the caps are shared
 *    (MKT-001 acceptance 3).
 *
 * Round trip is exact: `parse(serialize(parse(x)))` deep-equals `parse(x)`
 * because `serializeDesignSystem` writes keys in a fixed order and normalizes
 * every value through the same parsers the validator uses.
 */
import { z } from 'zod'
import { isColor, parseColor } from './color'
import { isFontKey } from '../fonts/registry'
import { EASING_KEYWORDS, THEMEABLE_TOKEN_NAMES, tokenSpec, type TokenSpec } from './registry'
import { PRINT_ROLES, validatePrintSet, type PrintSet } from '../design-tokens/print'

/** Document version. A bump means the migration chain in `migrations.ts` runs. */
export const DESIGN_DOC_VERSION = 1 as const

/** Derivation version, stored with each design (MKT-101 rule 6). */
export const DERIVATION_VERSION = 1 as const

/** Hard cap on a serialized document, bytes of UTF-8 (MKT-001 acceptance 3). */
export const DESIGN_DOC_MAX_BYTES = 32 * 1024

export const DESIGN_NAME_MAX = 80
export const DESIGN_DESCRIPTION_MAX = 400
export const DESIGN_TAGS_MAX = 12
export const DESIGN_TAG_MAX = 24
export const DESIGN_AUTHOR_MAX = 80
export const DESIGN_OVERRIDES_MAX = 96

/** Local design ids: lowercase, digits and dashes, 3-64 chars. */
export const DESIGN_ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,63}$/

/**
 * Substrings that must never appear in a design value, in any position. Each
 * one is a way to escape a CSS declaration or to make the browser fetch or
 * evaluate something: a design is applied by writing custom properties, so a
 * value containing a declaration separator or a function that loads a resource
 * is an injection attempt, not a mistake.
 */
export const FORBIDDEN_VALUE_FRAGMENTS = [
  ';',
  '}',
  '{',
  '/*',
  '*/',
  '\\',
  'url(',
  'URL(',
  'expression(',
  'expression (',
  '@import',
  'javascript:',
  '<',
  '>',
  '`',
  'attr(',
  'image(',
  'image-set(',
  'src(',
  'var(--color-',
] as const

/** True when a raw string carries a fragment that must never reach the DOM. */
export function hasForbiddenFragment(value: string): boolean {
  return FORBIDDEN_VALUE_FRAGMENTS.some((fragment) => value.includes(fragment))
}

/**
 * Control characters are never valid in a token value. Tab, newline and carriage
 * return are excluded: the stylesheet legitimately wraps long easings, and the
 * validator collapses whitespace before it matches a pattern.
 */
export function hasControlCharacter(value: string): boolean {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)
}

export type DesignMode = 'light' | 'dark'

/** The handful of author choices a design exposes; everything else is derived. */
export interface DesignSeeds {
  /** Page background for this mode. */
  bg: string
  /** Raised surface (cards, panels). */
  surface: string
  /** Primary text colour. */
  text: string
  /** Primary accent. */
  accent: string
  /** Secondary accent; defaults to a hue-shifted primary. */
  accent2?: string
  /** Status seeds; each defaults from the accent hue when omitted (MKT-101 rule 1). */
  success?: string
  warning?: string
  danger?: string
}

export type TokenMap = Record<string, string>

export interface DesignTypeChoices {
  display: string
  body: string
  mono: string
  arabicDisplay: string
  arabicBody: string
  /** Modular scale ratio for headings. */
  scale: 1.125 | 1.2 | 1.25
  /** Body size in px (14-22). */
  bodySize: number
}

export type RadiusScale = 'sharp' | 'soft' | 'round' | 'clay'
export type Density = 'compact' | 'comfortable' | 'spacious'
export type Elevation = 'flat' | 'subtle' | 'layered'

export interface DesignShapeChoices {
  radius: RadiusScale
  density: Density
  elevation: Elevation
}

export type MotionStyle = 'none' | 'calm' | 'lively'

export interface DesignMotionChoices {
  style: MotionStyle
}

/** Text and highlight colours for inline marks (BLK-022). */
export interface DesignMarks {
  /** Highlight background. */
  highlight: string
  /** Optional mark text colour; derived from the surface when omitted. */
  text?: string
}

export type DesignLicense = 'cc0' | 'cc-by' | 'all-rights'

export interface DesignSystem {
  v: typeof DESIGN_DOC_VERSION
  id: string
  name: string
  author: string
  license: DesignLicense
  description?: string
  tags: string[]
  seeds: Record<DesignMode, DesignSeeds>
  overrides?: Partial<Record<DesignMode, TokenMap>>
  type: DesignTypeChoices
  shape: DesignShapeChoices
  motion: DesignMotionChoices
  marks?: DesignMarks
  /**
   * The design's own print set (MKT-600), computed from its tokens when it is installed
   * and carried with the document so an export judges what the theme really declares.
   */
  print?: PrintSet
  /** Bumped whenever an edit recomputes the set, so a stale set is visible as stale. */
  printVersion?: number
  derivationVersion: number
}

export interface ValidationIssue {
  /** Dotted path into the document, e.g. `overrides.light.--hub-bg`. */
  path: string
  message: string
}

export type ValidationResult =
  { ok: true; value: DesignSystem } | { ok: false; issues: ValidationIssue[] }

// ── Value validators ────────────────────────────────────────────────────────

const LENGTH_PATTERN = /^(-?\d+(?:\.\d+)?)(px|rem)$/
const DURATION_PATTERN = /^(\d+(?:\.\d+)?)ms$/
const CUBIC_BEZIER_PATTERN =
  /^cubic-bezier\(\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\)$/
const RGB_TRIPLET_PATTERN = /^(\d{1,3}) (\d{1,3}) (\d{1,3})$/

/** 1rem = 16px, the app's root size; bounds in the registry are px. */
const REM_PX = 16

/**
 * Normalize a token value for its registry type. Returns the canonical string
 * the generator will print, or an error message. This is the single place a
 * design value becomes CSS, so every branch re-serializes from parsed data.
 */
export function normalizeTokenValue(
  raw: string,
  spec: TokenSpec,
): { ok: true; value: string } | { ok: false; message: string } {
  if (hasForbiddenFragment(raw)) return { ok: false, message: `forbidden fragment in "${raw}"` }
  if (hasControlCharacter(raw)) return { ok: false, message: 'control character in value' }
  const value = raw.trim().replace(/\s+/g, ' ')
  if (value.length === 0) return { ok: false, message: 'empty value' }
  if (value.length > 64) return { ok: false, message: 'value longer than 64 characters' }

  switch (spec.type) {
    case 'color': {
      const rgb = parseColor(value)
      if (!rgb) return { ok: false, message: `not a color: "${value}"` }
      // Print a parsed form, never the author's string: a color that arrived as
      // `color-mix(...)` is flattened here, so the CSS output cannot contain a
      // function call at all. Translucency is preserved (the soft status tints
      // rely on it) as `rgb(r g b / a)`, which is numbers only.
      const channel = (n: number) =>
        Math.min(255, Math.max(0, Math.round(n)))
          .toString(16)
          .padStart(2, '0')
      const alpha = rgb.a ?? 1
      if (alpha >= 1)
        return { ok: true, value: `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}` }
      return {
        ok: true,
        value: `rgb(${Math.round(rgb.r)} ${Math.round(rgb.g)} ${Math.round(rgb.b)} / ${trimNumber(alpha)})`,
      }
    }
    case 'rgb-triplet': {
      const match = RGB_TRIPLET_PATTERN.exec(value)
      if (!match) return { ok: false, message: 'expected "r g b" with channels 0-255' }
      const channels = [match[1], match[2], match[3]].map(Number)
      if (channels.some((n) => n < 0 || n > 255)) {
        return { ok: false, message: 'rgb channel out of range' }
      }
      return { ok: true, value: channels.join(' ') }
    }
    case 'length': {
      const match = LENGTH_PATTERN.exec(value)
      if (!match) return { ok: false, message: 'expected a px or rem length' }
      const amount = Number(match[1])
      const px = match[2] === 'rem' ? amount * REM_PX : amount
      if (spec.min !== undefined && px < spec.min) {
        return { ok: false, message: `${spec.name} minimum is ${spec.min}px` }
      }
      if (spec.max !== undefined && px > spec.max) {
        return { ok: false, message: `${spec.name} maximum is ${spec.max}px` }
      }
      return { ok: true, value: `${trimNumber(amount)}${match[2]}` }
    }
    case 'duration': {
      const match = DURATION_PATTERN.exec(value)
      if (!match) return { ok: false, message: 'expected a ms duration' }
      const ms = Number(match[1])
      if (spec.min !== undefined && ms < spec.min) {
        return { ok: false, message: `${spec.name} minimum is ${spec.min}ms` }
      }
      if (spec.max !== undefined && ms > spec.max) {
        return { ok: false, message: `${spec.name} maximum is ${spec.max}ms` }
      }
      return { ok: true, value: `${trimNumber(ms)}ms` }
    }
    case 'easing': {
      if ((EASING_KEYWORDS as readonly string[]).includes(value)) return { ok: true, value }
      const match = CUBIC_BEZIER_PATTERN.exec(value)
      if (!match) return { ok: false, message: 'expected an easing keyword or cubic-bezier()' }
      const points = [match[1], match[2], match[3], match[4]].map(Number)
      // CSS requires x in 0-1; y may overshoot, but bound it so a design cannot
      // produce a wildly bouncing interface.
      if (points[0] < 0 || points[0] > 1 || points[2] < 0 || points[2] > 1) {
        return { ok: false, message: 'cubic-bezier x values must be within 0-1' }
      }
      if (points[1] < -1 || points[1] > 2 || points[3] < -1 || points[3] > 2) {
        return { ok: false, message: 'cubic-bezier y values must be within -1-2' }
      }
      return { ok: true, value: `cubic-bezier(${points.map(trimNumber).join(', ')})` }
    }
    case 'keyword': {
      if (!spec.keywords?.includes(value)) {
        return { ok: false, message: `${spec.name} must be one of ${spec.keywords?.join(', ')}` }
      }
      return { ok: true, value }
    }
    case 'font-ref': {
      if (!spec.keywords?.includes(value)) {
        return { ok: false, message: `${spec.name} must reference a bundled font` }
      }
      return { ok: true, value }
    }
    case 'shadow':
    case 'gradient':
      // Never authorable: produced by the elevation rule, not by a document
      // (MKT-103 rule 5). Reaching here means a validator bug.
      return { ok: false, message: `${spec.name} is not authorable` }
  }
}

/** `1.50` → `1.5`, `20.0` → `20`; stable across platforms. */
export function trimNumber(value: number): string {
  return String(Number(value.toFixed(3)))
}

// ── Zod schema ──────────────────────────────────────────────────────────────

const safeString = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !hasControlCharacter(value), 'control character')
    .refine((value) => !hasForbiddenFragment(value), 'forbidden fragment')

const colorSchema = z
  .string()
  .max(64)
  .refine((value) => !hasForbiddenFragment(value), 'forbidden fragment')
  .refine((value) => isColor(value), 'not a color')

const seedsSchema = z.strictObject({
  bg: colorSchema,
  surface: colorSchema,
  text: colorSchema,
  accent: colorSchema,
  accent2: colorSchema.optional(),
  success: colorSchema.optional(),
  warning: colorSchema.optional(),
  danger: colorSchema.optional(),
})

const tokenMapSchema = z.record(z.string().max(48), z.string().max(64))

const typeSchema = z.strictObject({
  display: z.string().refine(isFontKey, 'unknown font key'),
  body: z.string().refine(isFontKey, 'unknown font key'),
  mono: z.string().refine(isFontKey, 'unknown font key'),
  arabicDisplay: z.string().refine(isFontKey, 'unknown font key'),
  arabicBody: z.string().refine(isFontKey, 'unknown font key'),
  scale: z.union([z.literal(1.125), z.literal(1.2), z.literal(1.25)]),
  bodySize: z.number().int().min(14).max(22),
})

const shapeSchema = z.strictObject({
  radius: z.enum(['sharp', 'soft', 'round', 'clay']),
  density: z.enum(['compact', 'comfortable', 'spacious']),
  elevation: z.enum(['flat', 'subtle', 'layered']),
})

const motionSchema = z.strictObject({
  style: z.enum(['none', 'calm', 'lively']),
})

const marksSchema = z.strictObject({
  highlight: colorSchema,
  text: colorSchema.optional(),
})

const designSystemSchema = z.strictObject({
  v: z.literal(DESIGN_DOC_VERSION),
  id: z.string().regex(DESIGN_ID_PATTERN, 'id must be lowercase letters, digits and dashes'),
  name: safeString(DESIGN_NAME_MAX).refine((value) => value.trim().length > 0, 'name is required'),
  author: safeString(DESIGN_AUTHOR_MAX),
  license: z.enum(['cc0', 'cc-by', 'all-rights']),
  description: safeString(DESIGN_DESCRIPTION_MAX).optional(),
  tags: z
    .array(safeString(DESIGN_TAG_MAX))
    .max(DESIGN_TAGS_MAX)
    .refine((tags) => new Set(tags).size === tags.length, 'duplicate tag'),
  seeds: z.strictObject({ light: seedsSchema, dark: seedsSchema }),
  overrides: z
    .strictObject({ light: tokenMapSchema.optional(), dark: tokenMapSchema.optional() })
    .optional(),
  type: typeSchema,
  shape: shapeSchema,
  motion: motionSchema,
  marks: marksSchema.optional(),
  print: z.record(z.string(), z.string()).optional(),
  printVersion: z.number().int().min(0).max(100000).optional(),
  derivationVersion: z.number().int().min(1).max(1000),
})

// ── Validation ──────────────────────────────────────────────────────────────

/**
 * Validate a parsed JSON value. `path` strings are dotted and include the
 * offending token name, which is what the import dialog shows (MKT-001
 * acceptance 1) and what the worker returns on publish (MKT-020 acceptance 2).
 */
export function validateDesignSystem(input: unknown): ValidationResult {
  const parsed = designSystemSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.') || '(root)',
        message: issue.message,
      })),
    }
  }
  const doc = parsed.data as DesignSystem
  const issues: ValidationIssue[] = []

  // Overrides: allowlisted names only, each value validated for its registry type.
  for (const mode of ['light', 'dark'] as const) {
    const map = doc.overrides?.[mode]
    if (!map) continue
    const entries = Object.entries(map)
    if (entries.length > DESIGN_OVERRIDES_MAX) {
      issues.push({
        path: `overrides.${mode}`,
        message: `at most ${DESIGN_OVERRIDES_MAX} overrides per mode`,
      })
    }
    for (const [name, value] of entries) {
      const spec = tokenSpec(name)
      const path = `overrides.${mode}.${name}`
      if (!spec) {
        issues.push({ path, message: `unknown token "${name}"` })
        continue
      }
      if (!THEMEABLE_TOKEN_NAMES.has(name)) {
        issues.push({ path, message: `token "${name}" is not authorable` })
        continue
      }
      const normalized = normalizeTokenValue(value, spec)
      if (!normalized.ok) issues.push({ path, message: normalized.message })
    }
  }

  // Type choices must be a coherent pairing: Latin faces for display/body/mono,
  // Arabic faces for the Arabic slots (MKT-104 rules 1-2).
  for (const key of ['display', 'body', 'mono'] as const) {
    if (!isFontKey(doc.type[key])) {
      issues.push({ path: `type.${key}`, message: `unknown font key "${doc.type[key]}"` })
    }
  }
  for (const key of ['arabicDisplay', 'arabicBody'] as const) {
    const value = doc.type[key]
    const isArabic = value === 'arabic-naskh' || value === 'arabic-sans'
    if (!isArabic) {
      issues.push({
        path: `type.${key}`,
        message: `must be an Arabic face (arabic-naskh or arabic-sans), got "${value}"`,
      })
    }
  }

  // Marks are colours too.
  for (const key of ['highlight', 'text'] as const) {
    const value = doc.marks?.[key]
    if (value !== undefined && !isColor(value)) {
      issues.push({ path: `marks.${key}`, message: `not a color: "${value}"` })
    }
  }

  // A stored print set is closed over the six roles: an unknown key or a missing role
  // is refused here rather than at export, where it would surface as a wrong sheet.
  if (doc.print) {
    const check = validatePrintSet(doc.print as Record<string, unknown>)
    if (!check.ok) {
      issues.push({
        path: 'print',
        message: check.unknown.length
          ? `unknown print role(s): ${check.unknown.join(', ')}`
          : `missing print role(s): ${check.missing.join(', ')}`,
      })
    } else if (Object.keys(doc.print).length !== PRINT_ROLES.length) {
      issues.push({ path: 'print', message: 'the print set must hold exactly six roles' })
    }
  }

  if (issues.length > 0) return { ok: false, issues }
  return { ok: true, value: canonicalize(doc) }
}

/**
 * Parse a JSON string (or an already-parsed value). Enforces the byte cap
 * before parsing so a 10 MB file is refused without being parsed.
 */
export function parseDesignSystem(input: string | unknown): ValidationResult {
  if (typeof input === 'string') {
    const bytes = new TextEncoder().encode(input).byteLength
    if (bytes > DESIGN_DOC_MAX_BYTES) {
      return {
        ok: false,
        issues: [
          {
            path: '(document)',
            message: `document is ${bytes} bytes; the cap is ${DESIGN_DOC_MAX_BYTES}`,
          },
        ],
      }
    }
    let json: unknown
    try {
      json = JSON.parse(input)
    } catch {
      return { ok: false, issues: [{ path: '(document)', message: 'not valid JSON' }] }
    }
    return validateDesignSystem(json)
  }
  return validateDesignSystem(input)
}

/**
 * Canonical form: fixed key order, every token value re-normalized. Two
 * documents that mean the same thing serialize identically, which is what
 * makes the round-trip guarantee and the "deterministic output" property test
 * meaningful.
 */
export function canonicalize(doc: DesignSystem): DesignSystem {
  const overrides = doc.overrides
    ? {
        light: doc.overrides.light ? normalizeTokenMap(doc.overrides.light) : undefined,
        dark: doc.overrides.dark ? normalizeTokenMap(doc.overrides.dark) : undefined,
      }
    : undefined
  const out: DesignSystem = {
    v: DESIGN_DOC_VERSION,
    id: doc.id,
    name: doc.name.trim(),
    author: doc.author.trim(),
    license: doc.license,
    ...(doc.description === undefined ? {} : { description: doc.description.trim() }),
    tags: [...new Set(doc.tags.map((tag) => tag.trim()).filter(Boolean))],
    seeds: {
      light: normalizeSeeds(doc.seeds.light),
      dark: normalizeSeeds(doc.seeds.dark),
    },
    ...(overrides ? { overrides: dropUndefined(overrides) } : {}),
    type: { ...doc.type },
    shape: { ...doc.shape },
    motion: { ...doc.motion },
    ...(doc.marks ? { marks: { ...doc.marks } } : {}),
    ...(doc.print ? { print: { ...doc.print } } : {}),
    ...(doc.printVersion === undefined ? {} : { printVersion: doc.printVersion }),
    derivationVersion: doc.derivationVersion,
  }
  return out
}

function normalizeSeeds(seeds: DesignSeeds): DesignSeeds {
  const out: DesignSeeds = {
    bg: hexOf(seeds.bg),
    surface: hexOf(seeds.surface),
    text: hexOf(seeds.text),
    accent: hexOf(seeds.accent),
  }
  for (const key of ['accent2', 'success', 'warning', 'danger'] as const) {
    const value = seeds[key]
    if (value !== undefined) out[key] = hexOf(value)
  }
  return out
}

function normalizeTokenMap(map: TokenMap): TokenMap {
  const out: TokenMap = {}
  for (const name of Object.keys(map).sort()) {
    const spec = tokenSpec(name)
    if (!spec) continue
    const normalized = normalizeTokenValue(map[name], spec)
    if (normalized.ok) out[name] = normalized.value
  }
  return out
}

function hexOf(value: string): string {
  const rgb = parseColor(value)
  if (!rgb) return value
  const channel = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`
}

function dropUndefined<T extends Record<string, unknown>>(value: T): T {
  for (const key of Object.keys(value)) {
    if (value[key] === undefined) delete value[key]
  }
  return value
}

/** Canonical JSON for a document (what a `.lhdesign` file contains). */
export function serializeDesignSystem(doc: DesignSystem): string {
  return JSON.stringify(canonicalize(doc), null, 2)
}

/** Serialized size in bytes, for the publish/import payload preview. */
export function designSystemBytes(doc: DesignSystem): number {
  return new TextEncoder().encode(serializeDesignSystem(doc)).byteLength
}

/** Shallow copy with a new id/name — the "duplicate" action (MKT-010.7). */
export function duplicateDesignSystem(doc: DesignSystem, id: string, name: string): DesignSystem {
  return canonicalize({ ...doc, id, name })
}
