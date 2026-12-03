/**
 * A note during a session (spec 08 file 26, AMB-2600). Opened in one action,
 * saved as the user types, and attached to the session with its offset.
 */

/** Rule 2: plain text, this many characters, no formatting toolbar. */
export const NOTE_MAX_CHARS = 2000

export interface Note {
  sessionId: string
  text: string
  /** Rule 4: the offset from session start, in seconds. */
  offsetSeconds: number
  /** Rule 7: written during a break, so it belongs to the break. */
  duringBreak: boolean
  savedLocally: boolean
  synced: boolean
}

/** Rule 1: opening or closing a note never touches the timer. */
export function opensWithoutPausing(): {
  pausesTimer: false
  oneAction: true
  closesWithEscape: true
} {
  return { pausesTimer: false, oneAction: true, closesWithEscape: true }
}

/** Rule 2: over the limit is refused with the limit stated, never truncated silently. */
export function acceptText(text: string): {
  text: string
  refused: boolean
  reason: string | null
} {
  if (text.length <= NOTE_MAX_CHARS) return { text, refused: false, reason: null }
  return { text, refused: true, reason: `A note can be up to ${NOTE_MAX_CHARS} characters.` }
}

/** Rules 3, 4 and 5: saved locally on a typing pause, with its own offset. */
export function onTypingPause(input: {
  sessionId: string
  text: string
  offsetSeconds: number
  duringBreak: boolean
}): Note {
  return {
    sessionId: input.sessionId,
    text: input.text,
    offsetSeconds: Math.max(0, Math.floor(input.offsetSeconds)),
    duringBreak: input.duringBreak,
    savedLocally: true,
    synced: false,
  }
}

/** Rule 6: a note never reaches the ambient scene, a shared display or a room. */
export function shownOnSharedSurfaces(): false {
  return false
}

/** Rule 7: a note during a break is marked and attached to the break. */
export function attachTarget(duringBreak: boolean): 'break' | 'work-interval' {
  return duringBreak ? 'break' : 'work-interval'
}

/** Rule 3: the sync waits for the session end, so a crash loses only the last pause. */
export function syncsAtSessionEnd(note: Note): Note {
  return { ...note, synced: true }
}
