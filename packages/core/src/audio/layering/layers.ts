/**
 * Layers in one soundscape (spec 08 file 32, AMB-200). At most four named
 * layers, a fixed graph order, and a failed layer skipped rather than silent.
 */

/** Rule 2: the master ceiling this slice applies to its own mix. */
export const MASTER_CEILING = 0.7

export type LayerKind = 'base' | 'texture' | 'accent' | 'tonal'

/** Rule 1 and 3: four kinds, and the graph order never changes. */
export const LAYER_ORDER: LayerKind[] = ['base', 'texture', 'accent', 'tonal']

export interface Layer {
  kind: LayerKind
  gain: number
  on: boolean
  loaded: boolean
}

/** Rules 2 and 4: the mix is the sum of the layers, capped, and removing one changes no other gain. */
export function mix(layers: Layer[]): { gain: number; skipped: LayerKind[] } {
  const skipped = layers.filter((layer) => layer.on && !layer.loaded).map((layer) => layer.kind)
  const sum = layers
    .filter((layer) => layer.on && layer.loaded)
    .reduce((total, layer) => total + Math.max(0, layer.gain), 0)
  return { gain: Math.min(sum, MASTER_CEILING), skipped }
}

/** Rule 3: a change to one layer never reorders the others. */
export function ordered(layers: Layer[]): Layer[] {
  return [...layers].sort((a, b) => LAYER_ORDER.indexOf(a.kind) - LAYER_ORDER.indexOf(b.kind))
}

/** Rule 4: no automatic compensation that would make the mix jump. */
export function afterRemoval(layers: Layer[], removed: LayerKind): Layer[] {
  return layers.filter((layer) => layer.kind !== removed)
}

/** Rule 7: a soundscape with no layers is not valid and cannot be saved. */
export function canSave(layers: Layer[]): { valid: boolean; reason: string | null } {
  if (layers.length === 0) return { valid: false, reason: 'A soundscape needs at least one layer.' }
  if (layers.length > LAYER_ORDER.length)
    return { valid: false, reason: 'A soundscape has at most four layers.' }
  return { valid: true, reason: null }
}

/** Rule 5: a layer that fails to load is skipped with a note. */
export function noteForSkipped(skipped: LayerKind[]): string | null {
  if (skipped.length === 0) return null
  return `${skipped.join(', ')} could not load and was left out.`
}
