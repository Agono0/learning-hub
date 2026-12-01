/**
 * Break and next session offers (spec 08 file 16, AMB-1602). Both are offered,
 * neither is pushed, and a break never counts as focus time.
 */

/** Rule 1: the break is a fifth of the session, capped here. */
export const BREAK_CAP_MINUTES = 15

/** Rule 1: the user's break setting, else a fifth of the session, capped. */
export function breakLengthMinutes(setting: number | null, sessionMinutes: number): number {
  if (setting !== null) return Math.max(1, setting)
  return Math.min(BREAK_CAP_MINUTES, Math.max(1, Math.round(sessionMinutes / 5)))
}

/** Rule 2: a break is its own record kind, so it never counts as focus. */
export function breakRecordKind(): 'break' {
  return 'break'
}

/** Rule 3: the next session is offered only when the plan has another block today. */
export function nextSessionOffer(blocksLeftToday: number): 'offered' | 'absent' {
  return blocksLeftToday > 0 ? 'offered' : 'absent'
}

/** Rule 4: nothing is preselected, and Enter closes the panel. */
export function preselectedAction(): null {
  return null
}

export function enterKey(): 'close' {
  return 'close'
}

/** Rule 6: a third break within the hour warns once and never blocks. */
export function thirdBreakWarning(breaksInLastHour: number): { warn: true; block: false } | null {
  return breaksInLastHour >= 2 ? { warn: true, block: false } : null
}

/** Rule 7: after a dismissal the offers stay closed until the next session ends. */
export function afterDismissal(): 'closed-until-next-session-end' {
  return 'closed-until-next-session-end'
}
