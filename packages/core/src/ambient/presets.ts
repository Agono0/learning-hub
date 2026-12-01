/**
 * Generated background presets (AMB-951).
 *
 * Five backgrounds drawn locally with no image files: drifting gradient, aurora,
 * star field, soft grid and paper grain. Each declares three bounded parameters
 * (speed, intensity, hue shift) and never exposes shader code, renders no faster
 * than 30 fps at 1x device pixel ratio, has a static frame used under reduced
 * motion and as the poster, is deterministic for a given seed so a shared scene
 * looks the same elsewhere, declares its GPU cost so low tier devices skip the
 * heavy ones, and needs the text scrim rule.
 */
import { contentName } from './content-names'

export const PRESET_IDS = [
  'drifting-gradient',
  'aurora',
  'star-field',
  'soft-grid',
  'paper-grain',
] as const

export type PresetId = (typeof PRESET_IDS)[number]

/** Rendering ceilings (rule 2). */
export const PRESET_RENDER = { maxFps: 30, maxPixelRatio: 1 } as const

export type DeviceTier = 'low' | 'mid' | 'high'

export interface PresetParam {
  key: 'speed' | 'intensity' | 'hueShift'
  min: number
  max: number
  default: number
}

export interface BackgroundPreset {
  id: PresetId
  params: readonly PresetParam[]
  /** Static frame under reduced motion and as the poster (rule 3). */
  hasStaticFrame: true
  gpuCost: DeviceTier
  /** Text always needs the scrim rule (rule 6). */
  requiresScrim: true
}

const PARAMS: readonly PresetParam[] = [
  { key: 'speed', min: 0, max: 1, default: 0.35 },
  { key: 'intensity', min: 0, max: 1, default: 0.5 },
  { key: 'hueShift', min: -180, max: 180, default: 0 },
]

export const BACKGROUND_PRESETS: readonly BackgroundPreset[] = PRESET_IDS.map((id) => ({
  id,
  params: PARAMS,
  hasStaticFrame: true,
  gpuCost:
    id === 'aurora' || id === 'star-field' ? 'high' : id === 'drifting-gradient' ? 'mid' : 'low',
  requiresScrim: true,
}))

/** Presets a device of this tier may run (rule 5). */
export function presetsForTier(tier: DeviceTier): PresetId[] {
  const allowed: DeviceTier[] =
    tier === 'high' ? ['low', 'mid', 'high'] : tier === 'mid' ? ['low', 'mid'] : ['low']
  return BACKGROUND_PRESETS.filter((preset) => allowed.includes(preset.gpuCost)).map((p) => p.id)
}

/** Clamps the three parameters into their bounds; nothing else is accepted. */
export function presetParams(
  id: PresetId,
  input: Partial<Record<PresetParam['key'], number>>,
): Record<PresetParam['key'], number> {
  const preset = BACKGROUND_PRESETS.find((p) => p.id === id)
  const out = { speed: 0, intensity: 0, hueShift: 0 }
  if (!preset) return out
  for (const param of preset.params) {
    const raw = input[param.key]
    const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : param.default
    out[param.key] = Math.min(param.max, Math.max(param.min, value))
  }
  return out
}

/** A stable seed for a scene, so the same scene draws the same frames (rule 4). */
export function presetSeed(id: PresetId, sceneSeed: number): number {
  let hash = 2_166_136_261 ^ (sceneSeed >>> 0)
  for (const ch of id) {
    hash ^= ch.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16_777_619) >>> 0
  }
  return hash >>> 0
}

/** Names in both languages, from the reviewed content names (rule 7). */
export function presetName(id: PresetId, locale: string): { name: string; translated: boolean } {
  return contentName(`preset-${id}`, locale)
}
