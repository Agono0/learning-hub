/**
 * Reading the plan on the ambient screen when it is long (spec 08 file 18,
 * AMB-1806). A cap, stated plainly, with the rest one action away.
 */

/** Rule 1: at most this many blocks are shown at once. */
export const MAX_BLOCKS_SHOWN = 3

/** Rule 2: the cap is a display limit, not a plan limit. */
export function planLimit(): null {
  return null
}

/** Rule 1: the blocks shown, nearest first, with the rest counted. */
export function visibleBlocks<T extends { startsAt: string }>(
  blocks: T[],
  nowIso: string,
): { shown: T[]; remaining: number } {
  const upcoming = blocks.filter((block) => block.startsAt >= nowIso)
  return {
    shown: upcoming.slice(0, MAX_BLOCKS_SHOWN),
    remaining: Math.max(0, upcoming.length - MAX_BLOCKS_SHOWN),
  }
}

/** Rule 3: the remaining count is said in plain words, never "and more". */
export function remainingText(remaining: number): string | null {
  if (remaining <= 0) return null
  return `${remaining} more ${remaining === 1 ? 'block' : 'blocks'} in your plan`
}

/** Rule 4: no scrolling carousel on the ambient screen. */
export function carousel(): false {
  return false
}

/** Rule 5: the cap applies to the ambient screen only. */
export function appliesToPlannerPage(): false {
  return false
}
