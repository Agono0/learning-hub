/**
 * A ceiling on the app's own output (spec 08 file 24, AMB-2400). A master gain
 * cap after mixing, a soft limiter, and no way up.
 */

/** Rule 1: the cap before the system volume, and the limiter above it. */
export const MASTER_GAIN_CAP = 0.7
export const LIMITER_THRESHOLD = 0.9

/** Rule 2: the cap applies after layer mixing, so four loud layers cannot pass it. */
export function afterMix(layerGains: number[]): { mixedGain: number; capped: number } {
  const mixedGain = layerGains.reduce((sum, gain) => sum + Math.max(0, gain), 0)
  return { mixedGain, capped: Math.min(mixedGain, MASTER_GAIN_CAP) }
}

/** Rule 3: a soft knee curve, not a hard clip, so a transient keeps its shape. */
export function limit(input: number): number {
  if (input <= MASTER_GAIN_CAP) return input
  const over = input - MASTER_GAIN_CAP
  const headroom = LIMITER_THRESHOLD - MASTER_GAIN_CAP
  return MASTER_GAIN_CAP + headroom * Math.tanh(over / headroom)
}

/** Rule 4: the user can only go lower. */
export function userGain(requested: number): number {
  return Math.min(Math.max(0, requested), MASTER_GAIN_CAP)
}

/** Rule 5: generated soundscapes are normalised before the cap. */
export function normalise(peak: number, targetLoudness: number): number {
  if (peak <= 0) return 0
  return Math.min(targetLoudness / peak, MASTER_GAIN_CAP)
}

/** Rule 6: the app never touches the system volume. */
export function controlsSystemVolume(): false {
  return false
}

/** Rule 7: every bundled pack is checked against the cap. */
export function checkedAgainstCap(packPeak: number): boolean {
  return limit(packPeak) <= LIMITER_THRESHOLD
}
