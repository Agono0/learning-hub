/**
 * Notifications during a break (spec 08 file 34, AMB-3203). The break end may
 * speak if the user asked; nothing else does.
 */

/** Rule 1 and 2: break end on by default, scene change by default. */
export const BREAK_END_ON_BY_DEFAULT = true
export const BREAK_END_FORM_DEFAULT = 'scene'

/** Rule 1 and 3: only the break end is allowed, and the session end waits. */
export function duringBreak(input: {
  kind: 'break-end' | 'session-end' | 'other'
  breakEndEnabled: boolean
}): {
  shown: boolean
  heldUntilBreakEnds: boolean
} {
  if (input.kind === 'break-end') return { shown: input.breakEndEnabled, heldUntilBreakEnds: false }
  if (input.kind === 'session-end') return { shown: false, heldUntilBreakEnds: true }
  return { shown: false, heldUntilBreakEnds: false }
}

/** Rule 4: no repeat and no escalation. */
export function repeats(): false {
  return false
}

export function escalates(): false {
  return false
}

/** Rules 5 and 6: nothing in a room, and a shared display uses a silent scene change. */
export function inRoom(): { shown: false } {
  return { shown: false }
}

export function onSharedDisplay(): { sceneChange: true; sound: false } {
  return { sceneChange: true, sound: false }
}

/** Rule 7: break notifications appear in the settings list with the other kinds. */
export function listedInSettings(): true {
  return true
}
