/**
 * Generated background presets (spec 08.09, AMB-951).
 *
 * A preset is drawn locally from a seed, never from an image file, and this registry is the one place
 * that says what a preset is allowed to expose: three bounded parameters (speed, intensity, hue
 * shift), a rough GPU cost, and whether it has a static frame for reduced motion and the poster. The
 * renderer reads its numbers from here, so a preset cannot drift into exposing raw shader code
 * (rule 1) or claim a frame budget the app does not keep (rule 2).
 *
 * Determinism (rule 4) comes from the seed in the scene document, not from this file: the same seed
 * with the same parameters draws the same frame on another device.
 */

export type GeneratedPresetId =
  'drifting-gradient' | 'aurora' | 'star-field' | 'soft-grid' | 'paper-grain'

/** The three parameters a preset may expose, all normalised 0..1 except the hue shift. */
export type PresetParamKey = 'speed' | 'intensity' | 'hueShift'

export interface PresetParamSpec {
  key: PresetParamKey
  min: number
  max: number
  step: number
  default: number
}

/** Coarse cost, so a device that reports a low tier can turn the heavy ones off (rule 5). */
export type GpuCost = 'low' | 'medium' | 'high'

export type DeviceTier = 'low' | 'medium' | 'high'

export interface GeneratedPreset {
  id: GeneratedPresetId
  /** i18n keys, so the picker names a preset in both languages (rule 7). */
  nameKey: string
  descriptionKey: string
  cost: GpuCost
  /** Every preset keeps a still frame for reduced motion and for the poster (rule 3). */
  staticFrame: true
  /**
   * How the preset treats the theme, said out loud so the picker can state it: `theme` adapts (paper
   * is cream on a light page and dark paper on a dark one), `dark` is a deliberately dark surface
   * whatever the page does (a star field that turned pale would not be a star field).
   */
  surface: 'theme' | 'dark'
  params: readonly PresetParamSpec[]
}

const speed = { key: 'speed' as const, min: 0, max: 1, step: 0.05, default: 0.4 }
const intensity = { key: 'intensity' as const, min: 0, max: 1, step: 0.05, default: 0.6 }
const hueShift = { key: 'hueShift' as const, min: -180, max: 180, step: 5, default: 0 }

export const GENERATED_PRESETS: readonly GeneratedPreset[] = [
  {
    id: 'drifting-gradient',
    nameKey: 'ambient.preset.driftingGradient',
    descriptionKey: 'ambient.preset.driftingGradient.body',
    cost: 'low',
    staticFrame: true,
    surface: 'theme',
    params: [speed, intensity, hueShift],
  },
  {
    id: 'aurora',
    nameKey: 'ambient.preset.aurora',
    descriptionKey: 'ambient.preset.aurora.body',
    cost: 'medium',
    staticFrame: true,
    surface: 'theme',
    params: [speed, intensity, hueShift],
  },
  {
    id: 'star-field',
    nameKey: 'ambient.preset.starField',
    descriptionKey: 'ambient.preset.starField.body',
    cost: 'low',
    staticFrame: true,
    surface: 'dark',
    params: [intensity, hueShift],
  },
  {
    id: 'soft-grid',
    nameKey: 'ambient.preset.softGrid',
    descriptionKey: 'ambient.preset.softGrid.body',
    cost: 'low',
    staticFrame: true,
    surface: 'dark',
    params: [speed, intensity, hueShift],
  },
  {
    id: 'paper-grain',
    nameKey: 'ambient.preset.paperGrain',
    descriptionKey: 'ambient.preset.paperGrain.body',
    cost: 'high',
    staticFrame: true,
    surface: 'theme',
    params: [intensity, hueShift],
  },
]

export const GENERATED_PRESET_IDS: readonly GeneratedPresetId[] = GENERATED_PRESETS.map(
  (preset) => preset.id,
)

export function presetById(id: string): GeneratedPreset | null {
  return GENERATED_PRESETS.find((preset) => preset.id === id) ?? null
}

/**
 * A preset's parameters with every value inside its bounds and every missing one at its default.
 * A stored document can carry a value from an older build, so this never trusts what it reads.
 */
export function resolvePresetParams(
  id: GeneratedPresetId,
  stored: Partial<Record<PresetParamKey, number>> | null | undefined,
): Record<PresetParamKey, number> {
  const preset = presetById(id)
  const resolved = { speed: 0, intensity: 0, hueShift: 0 }
  if (!preset) return resolved
  for (const spec of preset.params) {
    const value = stored?.[spec.key]
    resolved[spec.key] =
      typeof value === 'number' && Number.isFinite(value)
        ? Math.min(spec.max, Math.max(spec.min, value))
        : spec.default
  }
  return resolved
}

/** Heavy presets are off on a device that reports a low tier (rule 5). */
export function presetAllowedOnTier(id: GeneratedPresetId, tier: DeviceTier): boolean {
  const preset = presetById(id)
  if (!preset) return false
  if (preset.cost === 'high') return tier !== 'low'
  return true
}

/** The animated layer never runs above 30 fps or above 1x device pixel ratio (rule 2). */
export function animatedLayerBudget(): { fps: number; pixelRatio: number } {
  return { fps: 30, pixelRatio: 1 }
}
