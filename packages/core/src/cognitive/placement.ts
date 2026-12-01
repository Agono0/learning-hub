/**
 * @file placement.ts
 * @description Where the primary actions sit, on every screen (spec 16.67 OBS-002).
 *
 * A reader who has to hunt for Save on each screen pays a small tax on every screen. The fix is not a
 * better icon, it is the same place every time, and the same place mirrored for a right to left
 * language rather than moved by hand.
 *
 * This module is the table and the mirroring. It returns a logical slot, and the physical side only
 * when a caller needs one, derived from direction rather than stored, so a language switch flips
 * placement without a second setting.
 */

/** Where an action belongs, in reading order rather than in pixels. */
export type ActionSlot = 'leading' | 'trailing' | 'primary'

/** The actions whose place is fixed (rules 1 to 3). */
export const ACTION_PLACEMENTS: Readonly<Record<string, ActionSlot>> = {
  back: 'leading',
  save: 'trailing',
  cancel: 'trailing',
  primary: 'primary',
}

/** The slot an action belongs in, or null for an action nobody placed. */
export function slotFor(action: string): ActionSlot | null {
  return ACTION_PLACEMENTS[action] ?? null
}

/** True when an action is in the slot the table gives it (rule 1). */
export function isPlacedCorrectly(action: string, slot: ActionSlot): boolean {
  const expected = slotFor(action)
  return expected !== null && expected === slot
}

/**
 * The physical side a slot lands on, which mirrors for a right to left language (rule 4): leading is
 * the left in a left to right language and the right in Arabic, and the primary action sits at the end
 * of the reading direction rather than always at the right.
 */
export function physicalSide(slot: ActionSlot, dir: 'ltr' | 'rtl'): 'left' | 'right' {
  const leading = dir === 'rtl' ? 'right' : 'left'
  const trailing = dir === 'rtl' ? 'left' : 'right'
  switch (slot) {
    case 'leading':
      return leading
    case 'trailing':
      return trailing
    case 'primary':
      return dir === 'rtl' ? 'left' : 'right'
  }
}

/** True when two actions share a slot, which is how a screen ends up with Save and Cancel swapped. */
export function sameSlot(first: string, second: string): boolean {
  const a = slotFor(first)
  return a !== null && a === slotFor(second)
}
