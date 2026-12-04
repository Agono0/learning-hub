/**
 * Pen presets with named slots (spec 18/01 INK-002). Pure model: no canvas, no DOM, no clock.
 *
 * A preset is a named pen: a pattern (solid, dashed, dotted), a base width, an ordered list of color
 * slots, and an optional pressure response. The default preset reproduces the colors and widths the first
 * ink pad shipped with, so nothing a user already drew changes look.
 *
 * The pressure response itself lives in `../penhints/pressure` (HNG-001): one curve for the whole app,
 * so a preset decides where the curve starts and ends, never its shape.
 */
import { DEFAULT_CURVE, strokeWidth, type PressureCurve } from '../penhints/pressure'

export type PenPattern = 'solid' | 'dashed' | 'dotted'
export type PresetTool = 'pen' | 'highlighter'

export const PEN_PATTERNS: readonly PenPattern[] = ['solid', 'dashed', 'dotted']
export const MAX_PRESETS = 24
export const MAX_COLOR_SLOTS = 12
/** A width under half a page point disappears in print, so it is refused (spec 18/20 IRQ-003 rule 4). */
export const MIN_PRESET_WIDTH = 0.5
export const MAX_PRESET_WIDTH = 48
export const MAX_PRESET_NAME = 40
/** Pressure never shrinks a stroke below this share of its base width, so a light touch still draws. */
export const MIN_PRESSURE_FLOOR = 0.2
export const DEFAULT_PRESSURE_FLOOR = 0.4
export const HIGHLIGHTER_OPACITY = 0.35

export interface InkPressure {
  enabled: boolean
  /** Share of the base width at pressure 0, from MIN_PRESSURE_FLOOR to 1. */
  floor: number
}

export interface InkPreset {
  /** Stable id, the sync key. */
  id: string
  name: string
  tool: PresetTool
  pattern: PenPattern
  /** Base width in page units. */
  width: number
  /** Ordered colors, the first is the active one when the preset is picked. */
  colorSlots: string[]
  pressure: InkPressure
  sort: number
}

/** The six colors and three widths of the first ink pad, in its order. */
export const DEFAULT_COLOR_SLOTS: readonly string[] = [
  '#e2e8f0',
  '#818cf8',
  '#34d399',
  '#fbbf24',
  '#f87171',
  '#38bdf8',
]
export const DEFAULT_WIDTHS: readonly number[] = [2, 4, 8]

export const DEFAULT_PRESET_ID = 'default'

export function defaultPresets(): InkPreset[] {
  return [
    {
      id: DEFAULT_PRESET_ID,
      name: 'Default',
      tool: 'pen',
      pattern: 'solid',
      width: DEFAULT_WIDTHS[1]!,
      colorSlots: [...DEFAULT_COLOR_SLOTS],
      pressure: { enabled: false, floor: DEFAULT_PRESSURE_FLOOR },
      sort: 0,
    },
    {
      id: 'highlighter',
      name: 'Highlighter',
      tool: 'highlighter',
      pattern: 'solid',
      width: 16,
      colorSlots: ['#fbbf24', '#34d399', '#38bdf8', '#f87171'],
      pressure: { enabled: false, floor: 1 },
      sort: 1,
    },
  ]
}

export type PresetError =
  'bad-id' | 'bad-name' | 'bad-tool' | 'bad-pattern' | 'bad-width' | 'bad-colors' | 'bad-pressure'

export type PresetResult = { ok: true; preset: InkPreset } | { ok: false; error: PresetError }

const COLOR_RE = /^#[0-9a-fA-F]{6}$/
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/

/** Strip control and bidi override characters and collapse spaces, so a name cannot spoof a neighbour. */
export function cleanPresetName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Validate untrusted input and return a clean preset. Never throws. */
export function validatePreset(input: unknown): PresetResult {
  if (!input || typeof input !== 'object') return { ok: false, error: 'bad-id' }
  const p = input as Record<string, unknown>
  if (typeof p.id !== 'string' || !ID_RE.test(p.id)) return { ok: false, error: 'bad-id' }
  const name = typeof p.name === 'string' ? cleanPresetName(p.name) : ''
  if (!name || [...name].length > MAX_PRESET_NAME) return { ok: false, error: 'bad-name' }
  const tool = p.tool ?? 'pen'
  if (tool !== 'pen' && tool !== 'highlighter') return { ok: false, error: 'bad-tool' }
  const pattern = p.pattern ?? 'solid'
  if (!PEN_PATTERNS.includes(pattern as PenPattern)) return { ok: false, error: 'bad-pattern' }
  const width = p.width
  if (
    typeof width !== 'number' ||
    !Number.isFinite(width) ||
    width < MIN_PRESET_WIDTH ||
    width > MAX_PRESET_WIDTH
  )
    return { ok: false, error: 'bad-width' }
  const slots = p.colorSlots
  if (
    !Array.isArray(slots) ||
    slots.length < 1 ||
    slots.length > MAX_COLOR_SLOTS ||
    !slots.every((c) => typeof c === 'string' && COLOR_RE.test(c))
  )
    return { ok: false, error: 'bad-colors' }
  const colors = (slots as string[]).map((c) => c.toLowerCase())
  if (new Set(colors).size !== colors.length) return { ok: false, error: 'bad-colors' }
  const pr = (p.pressure ?? { enabled: false, floor: DEFAULT_PRESSURE_FLOOR }) as Record<
    string,
    unknown
  >
  if (
    typeof pr !== 'object' ||
    typeof pr.enabled !== 'boolean' ||
    typeof pr.floor !== 'number' ||
    !Number.isFinite(pr.floor)
  )
    return { ok: false, error: 'bad-pressure' }
  // A floor below the minimum is raised, not refused: the range is reduced, never removed.
  const floor = Math.min(1, Math.max(MIN_PRESSURE_FLOOR, pr.floor))
  const sort = typeof p.sort === 'number' && Number.isInteger(p.sort) && p.sort >= 0 ? p.sort : 0
  return {
    ok: true,
    preset: {
      id: p.id,
      name,
      tool,
      pattern: pattern as PenPattern,
      width,
      colorSlots: colors,
      pressure: { enabled: pr.enabled, floor },
      sort,
    },
  }
}

/** The presets to show: the stored ones in order, or the defaults when the user has none. */
export function resolvePresets(stored: readonly InkPreset[]): InkPreset[] {
  if (stored.length === 0) return defaultPresets()
  return [...stored].sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id))
}

/** Move one color slot, by drag or by keyboard. Out-of-range moves return the same order. */
export function moveColorSlot(slots: readonly string[], from: number, to: number): string[] {
  const out = [...slots]
  if (from === to || from < 0 || to < 0 || from >= out.length || to >= out.length) return out
  const [item] = out.splice(from, 1)
  out.splice(to, 0, item!)
  return out
}

export interface DeviceInkCaps {
  /** True when the pointer reports pressure (a stylus). */
  pressure: boolean
}

/** A preset that needs a hardware feature shows as limited on a device without it, never as an error. */
export function presetLimits(preset: InkPreset, caps: DeviceInkCaps): { pressureLimited: boolean } {
  return { pressureLimited: preset.pressure.enabled && !caps.pressure }
}

/**
 * The drawn width at one pressure reading (spec 18/20 IRQ-004). Without pressure response, or with no
 * reading at all, the base width is returned and no variation is invented (rule 4); a zero reading is
 * the floor of the band, not a hairline (rule 5), and the width never leaves `floor` to 1 of the base
 * (rule 2). The preset decides where the response starts and ends; the curve lives in
 * `../penhints/pressure` (HNG-001).
 */
export function widthAtPressure(
  preset: InkPreset,
  pressure: number | null,
  curve: PressureCurve = DEFAULT_CURVE,
): number {
  if (!preset.pressure.enabled || pressure === null) return preset.width
  // The preset supplies the floor and keeps its own width at full pressure; the device supplies the
  // curve, so a firm pen and a light pen reach the same width by different routes (HNG-001 rule 7).
  return strokeWidth(preset.width, pressure, 'pen', curve, preset.pressure.floor, 1)
}

/** SVG stroke-dasharray for a pattern at a width; null for a solid line. */
export function dashArray(pattern: PenPattern, width: number): string | null {
  if (pattern === 'dashed') return `${round(width * 4)} ${round(width * 3)}`
  if (pattern === 'dotted') return `0.01 ${round(width * 2)}`
  return null
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}

/** Opacity for a tool: the highlighter is translucent so it blends under text, a pen is opaque. */
export function toolOpacity(tool: PresetTool): number {
  return tool === 'highlighter' ? HIGHLIGHTER_OPACITY : 1
}
