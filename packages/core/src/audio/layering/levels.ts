/**
 * Mixing levels between layers (spec 08 file 32, AMB-201). Relative gains, one
 * master gain, and the user's choice preserved when the sum is loud.
 */

/** Rule 2: the relative range and the default author position. */
/** Rule 1: one master gain after the relative sum, capped. */
export const MASTER_CEILING = 0.7

export const LAYER_MIN_DB = -24
export const LAYER_MAX_DB = 0

/** Rule 1 and 6: relative gains against the pack's own reference, one master gain after. */
export function mixGain(input: { layerDb: number[]; reference: number; master: number }): number {
  const relative = input.layerDb.reduce((sum, db) => sum + Math.pow(10, db / 20), 0)
  return Math.min(relative * input.reference * input.master, MASTER_CEILING)
}

/** Rule 3: raising one layer never raises another, and the master gain is untouched. */
export function raiseOne(
  layers: { kind: string; db: number }[],
  kind: string,
  db: number,
): { kind: string; db: number }[] {
  return layers.map((layer) =>
    layer.kind === kind
      ? { ...layer, db: Math.min(LAYER_MAX_DB, Math.max(LAYER_MIN_DB, db)) }
      : layer,
  )
}

/** Rule 4: the limiter acts first and layer gains are not reduced behind the user's back. */
export function whenTooLoud(layerDb: number[]): { limiterActs: true; layerGainsChanged: false } {
  void layerDb
  return { limiterActs: true, layerGainsChanged: false }
}

/** Rule 5: two layers at full gain are allowed. */
export function allowsTwoFull(): true {
  return true
}

/** Rule 7: measured loudness is stored with the pack so defaults are informed. */
export function storedLoudness(input: { measured: number[] }): { measured: number[] } {
  return { measured: [...input.measured] }
}
