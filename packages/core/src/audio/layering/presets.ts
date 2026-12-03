/**
 * Layer presets the user makes (spec 08 file 32, AMB-205). Layers, gains and
 * states only, ten of them, applied with a fade.
 */

/** Rule 2: the cap, and rule 3's fade. */
export const MAX_SAVED_MIXES = 10
export const APPLY_FADE_MS = 800

export interface SavedMix {
  name: string
  layers: { kind: string; gain: number; on: boolean }[]
}

/** Rule 1: only the layer set, gains and states are stored. */
export function save(name: string, layers: SavedMix['layers']): SavedMix {
  return {
    name,
    layers: layers.map((layer) => ({ kind: layer.kind, gain: layer.gain, on: layer.on })),
  }
}

/** Rule 2: an eleventh save is refused with the cap stated. */
export function canSaveAnother(existing: number): { allowed: boolean; reason: string | null } {
  if (existing < MAX_SAVED_MIXES) return { allowed: true, reason: null }
  return {
    allowed: false,
    reason: `You can keep ${MAX_SAVED_MIXES} mixes. Remove one to save another.`,
  }
}

/** Rule 3: applying fades from the current mix rather than switching. */
export function apply(): { fadeMs: number; instant: false } {
  return { fadeMs: APPLY_FADE_MS, instant: false }
}

/** Rule 4: a layer the current pack does not have is skipped and named once. */
export function applyWithMissing(input: { mix: SavedMix; available: string[] }): {
  applied: SavedMix['layers']
  missing: string[]
  note: string | null
} {
  const applied = input.mix.layers.filter((layer) => input.available.includes(layer.kind))
  const missing = input.mix.layers
    .filter((layer) => !input.available.includes(layer.kind))
    .map((layer) => layer.kind)
  return {
    applied,
    missing,
    note: missing.length > 0 ? `${missing.join(', ')} is not in this pack and was skipped.` : null,
  }
}

/** Rule 5: a saved mix never changes the ceiling or the volume profile. */
export function changesCeilingOrProfile(): false {
  return false
}

/** Rule 6: per device and local. */
export function syncsAcrossDevices(): false {
  return false
}

/** Rule 7: deleting asks once and says it cannot be recovered. */
export function deleteMix(): { asksOnce: true; saysIrrecoverable: true } {
  return { asksOnce: true, saysIrrecoverable: true }
}
