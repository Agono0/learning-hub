/**
 * ARE-123: motor-impairment accommodations. 44 pixel targets everywhere, no drag requirement, aids
 * that stack by multiplication up to 3x, and a focus or tap equivalent for every hover reveal
 * (spec 24.8).
 */
export const MIN_TARGET_PX = 44
export const MAX_TIME_FACTOR = 3

/** Rule 1: every interactive target, map cells and flag toggles included. */
export function targetSize(
  widthPx: number,
  heightPx: number,
): {
  passes: boolean
  minPx: number
} {
  return { passes: widthPx >= MIN_TARGET_PX && heightPx >= MIN_TARGET_PX, minPx: MIN_TARGET_PX }
}

/** Rule 2: an ordering question is completable without a drag. */
export function orderingWithoutDrag(items: readonly string[]): {
  tapToPlace: true
  keyboardMove: true
  dragRequired: false
  steps: string[]
} {
  return {
    tapToPlace: true,
    keyboardMove: true,
    dragRequired: false,
    steps: items.map((item, index) => `${index + 1}.${item}`),
  }
}

/** Rule 3: aids multiply and the product is capped at 3x, never additive. */
export function extendedTimeFactor(factors: readonly number[]): {
  factor: number
  capped: boolean
} {
  const product = factors.reduce((acc, factor) => acc * factor, 1)
  return product > MAX_TIME_FACTOR
    ? { factor: MAX_TIME_FACTOR, capped: true }
    : { factor: product, capped: false }
}

/** Rule 4: a hover reveal has a focus and a tap twin. */
export function hoverReveal(label: string): {
  hover: string
  focus: string
  tap: string
  equivalent: true
} {
  return { hover: label, focus: label, tap: label, equivalent: true }
}
