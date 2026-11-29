import { handleRovingKey, type NavigationOrientation } from '@learning-hub/core/a11y'

export interface CompositeItem {
  id: string
  disabled?: boolean
}

/** Preserve identity through reorders; choose a live neighbour after removal/disable. */
export function reconcileCompositeIndex(
  items: CompositeItem[],
  id: string | null,
  fallback = 0,
): number {
  const retained = items.findIndex((item) => item.id === id && !item.disabled)
  if (retained >= 0) return retained
  if (!items.length) return -1
  const start = Math.min(Math.max(fallback, 0), items.length - 1)
  for (let offset = 0; offset < items.length; offset++) {
    const index = (start + offset) % items.length
    if (!items[index]!.disabled) return index
  }
  return -1
}

/** Adapt physical horizontal arrows to visual direction, leaving vertical keys alone. */
export function compositeKeyIndex(
  items: CompositeItem[],
  index: number,
  key: string,
  orientation: NavigationOrientation = 'horizontal',
  rtl = false,
  loop = true,
): { index: number; handled: boolean } {
  if (index < 0 || !items.some((item) => !item.disabled)) return { index: -1, handled: false }
  const physical = rtl
    ? key === 'ArrowLeft'
      ? 'ArrowRight'
      : key === 'ArrowRight'
        ? 'ArrowLeft'
        : key
    : key
  const result = handleRovingKey({ items, focusedIndex: index, orientation, loop }, physical)
  return { index: result.state.focusedIndex, handled: result.handled }
}
