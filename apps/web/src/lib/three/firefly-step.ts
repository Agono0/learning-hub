/** Drift of one firefly over one frame, scaled to the frame time (spec 07/MKT-39601). */
const REFERENCE_FPS = 60
const MAX_DELTA = 0.1

export function fireflyDrift(
  elapsed: number,
  seed: number,
  delta: number,
): { dx: number; dz: number } {
  const t = elapsed * 0.5 + seed
  const frames = Math.min(Math.max(delta, 0), MAX_DELTA) * REFERENCE_FPS
  return { dx: Math.sin(t * 0.9) * 0.004 * frames, dz: Math.cos(t * 0.7) * 0.004 * frames }
}
