/**
 * The arithmetic behind a slider that also accepts a typed number (spec 16.77 UIK-003).
 *
 * Kept out of the component so it can be tested without a DOM: a person who cannot drag precisely
 * types a value, and the typed value has to land on the same scale as the track, inside the bounds,
 * on a step, and never NaN. Text that cannot be read leaves the current setting alone rather than
 * snapping it to the minimum, which is what a bare Number() would do.
 */
export interface SliderBounds {
  min: number
  max: number
  step: number
}

/** Clamps into the bounds. */
export function clampToBounds(value: number, bounds: SliderBounds): number {
  return Math.min(bounds.max, Math.max(bounds.min, value))
}

/** Snaps to the nearest step measured from the minimum, then clamps. */
export function snapToStep(value: number, bounds: SliderBounds): number {
  const step = bounds.step > 0 ? bounds.step : 1
  const steps = Math.round((value - bounds.min) / step)
  const snapped = bounds.min + steps * step
  // Round to the step's own precision so a 0.1 step does not produce 0.30000000000000004.
  const decimals = (String(step).split('.')[1] ?? '').length
  return clampToBounds(Number(snapped.toFixed(decimals)), bounds)
}

/** Reads a typed value: null when the text is empty or not a number. */
export function parseSliderInput(raw: string, bounds: SliderBounds): number | null {
  const text = raw.trim()
  if (!text) return null
  const parsed = Number(text)
  if (!Number.isFinite(parsed)) return null
  return snapToStep(parsed, bounds)
}

/**
 * The value the slider should take after typing. Unreadable input keeps the current value, so a
 * half-typed "1" on the way to "15" cannot move the track to the minimum and back.
 */
export function nextSliderValue(raw: string, current: number, bounds: SliderBounds): number {
  const parsed = parseSliderInput(raw, bounds)
  return parsed === null ? current : parsed
}
