/**
 * Picking a color (spec 09 COL-1113). A member may take any free color, a color an active member
 * already uses shows as taken, the pick is kept for that workspace only, and resetting returns to
 * the automatic color. A young member picks only from the first six.
 */
import { PALETTE, PALETTE_SIZE } from './color'

export const YOUNG_COLOR_LIMIT = 6

export type PickProblem = 'color.index' | 'color.taken' | 'color.young'

/** What refuses a pick, or null when it may be stored. */
export function pickProblem(input: {
  index: number
  taken: readonly number[]
  young: boolean
}): PickProblem | null {
  if (!Number.isInteger(input.index) || input.index < 0 || input.index >= PALETTE_SIZE)
    return 'color.index'
  if (input.young && input.index >= YOUNG_COLOR_LIMIT) return 'color.young'
  if (input.taken.includes(input.index)) return 'color.taken'
  return null
}

/** The colors a member may still take: the free ones, and for a young member only the first six. */
export function availableColors(input: {
  taken: readonly number[]
  young: boolean
}): { index: number; name: string; taken: boolean }[] {
  return PALETTE.filter((color) => !input.young || color.index < YOUNG_COLOR_LIMIT).map(
    (color) => ({ index: color.index, name: color.name, taken: input.taken.includes(color.index) }),
  )
}

/** Reset returns the member to the automatic color. */
export function resetToAuto(): { colorIndex: null } {
  return { colorIndex: null }
}
