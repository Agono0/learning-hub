/**
 * ARE-121: keyboard-only exam completion. Native keyboard models per control, F to flag, arrows to
 * move, Enter on the map, submit at the end of the tab order and via a documented shortcut with a
 * confirm, no trap, and a 3 pixel focus ring under increased contrast (spec 24.8).
 */
export type ExamKeyAction =
  | 'flag'
  | 'next'
  | 'previous'
  | 'open_map'
  | 'jump'
  | 'submit'
  | 'none'

/** Rule 2: the documented keys, and nothing that steals a typing key. */
export function examKeyAction(key: string, context: 'question' | 'text_answer' | 'map'): ExamKeyAction {
  if (context === 'text_answer') return 'none'
  if (key === 'f' || key === 'F') return 'flag'
  if (key === 'ArrowRight' || key === 'ArrowDown') return 'next'
  if (key === 'ArrowLeft' || key === 'ArrowUp') return 'previous'
  if (key === 'm' || key === 'M') return 'open_map'
  if (key === 'Enter' && context === 'map') return 'jump'
  return 'none'
}

/** Rule 3: submit is last in the tab order and its shortcut asks for confirmation. */
export function submitControl(shortcut: string): {
  tabOrder: 'last'
  shortcut: string
  needsConfirm: true
} {
  return { tabOrder: 'last', shortcut, needsConfirm: true }
}

/** Rule 4: a trap is a cycle that never leaves the region, so the exit must exist. */
export function trapFree(region: { name: string; exits: number }): {
  trapFree: boolean
  reason: string
} {
  return region.exits > 0
    ? { trapFree: true, reason: 'exit_present' }
    : { trapFree: false, reason: `no_exit_in_${region.name}` }
}

/** Rule 5: the focus ring is 3 pixels under increased contrast, and never zero. */
export function focusRing(increasedContrast: boolean): { widthPx: number; visible: true } {
  return { widthPx: increasedContrast ? 3 : 2, visible: true }
}

/** Arabic and RTL: focus order reverses in an RTL exam. */
export function examFocusOrder(
  items: readonly string[],
  direction: 'rtl' | 'ltr',
): { order: string[]; reversed: boolean } {
  return direction === 'rtl'
    ? { order: [...items].reverse(), reversed: true }
    : { order: [...items], reversed: false }
}
