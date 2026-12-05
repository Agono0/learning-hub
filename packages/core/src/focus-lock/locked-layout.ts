/**
 * The locked screen's layout contract (AMB-1303).
 *
 * Five elements and nothing else: the remaining time, the task title on one
 * truncated line, the soundscape bar, a note field that saves locally on blur,
 * and the exit control. No streak, no stats, no upsell, no tips, no navigation.
 * Controls are keyboard reachable with a visible focus ring, state changes are
 * announced politely, body text never drops below 16 px, and the screen works
 * offline for the whole session because it needs nothing from the network.
 */

/** The only elements the locked screen renders, in reading order (rules 1 and 2). */
export const LOCKED_ELEMENTS = [
  'remaining-time',
  'task-title',
  'soundscape-bar',
  'note-field',
  'exit-control',
] as const

export type LockedElement = (typeof LOCKED_ELEMENTS)[number]

/** Accessibility floors (rules 4 and 6). */
export const LOCKED_A11Y = {
  focusRingMinPx: 2,
  focusRingMinContrast: 3,
  bodyMinPx: 16,
} as const

/** The note field saves on blur and has no save button (rule 3). */
export const NOTE_SAVES_ON_BLUR = true
export const NOTE_SAVE_BUTTON = false

/** State changes are announced politely, never interrupting (rule 5). */
export const ANNOUNCE_POLITENESS = 'polite' as const

export type SessionStateChange = 'start' | 'pause' | 'resume' | 'end'

export interface LockedLayoutModel {
  elements: readonly LockedElement[]
  taskTitle: string | null
  note: { collapsedUntilFocused: boolean; savesOnBlur: true; saveButton: false }
  focusRing: { minPx: number; minContrast: number }
  bodyMinPx: number
  announcements: { politeness: 'polite' }
  /** The screen needs no network for its whole duration (rule 7). */
  offline: true
}

/** Cuts the task title to one line at a word boundary. */
export function lockedTaskTitle(title: string | null | undefined, max = 60): string | null {
  if (typeof title !== 'string') return null
  const trimmed = title.trim()
  if (trimmed === '') return null
  const chars = Array.from(trimmed)
  if (chars.length <= max) return trimmed
  const slice = chars.slice(0, max).join('')
  const boundary = slice.lastIndexOf(' ')
  return `${(boundary > 0 ? slice.slice(0, boundary) : slice).trimEnd()}…`
}

/** What the locked screen may render. */
export function lockedLayout(taskTitle?: string | null): LockedLayoutModel {
  return {
    elements: LOCKED_ELEMENTS,
    taskTitle: lockedTaskTitle(taskTitle),
    note: {
      collapsedUntilFocused: true,
      savesOnBlur: NOTE_SAVES_ON_BLUR,
      saveButton: NOTE_SAVE_BUTTON,
    },
    focusRing: {
      minPx: LOCKED_A11Y.focusRingMinPx,
      minContrast: LOCKED_A11Y.focusRingMinContrast,
    },
    bodyMinPx: LOCKED_A11Y.bodyMinPx,
    announcements: { politeness: ANNOUNCE_POLITENESS },
    offline: true,
  }
}

/** The announcement for a state change, or null for a change nobody announces. */
export function announce(change: SessionStateChange): {
  politeness: 'polite'
  key: string
} {
  return { politeness: ANNOUNCE_POLITENESS, key: `ambient.lock.announce.${change}` }
}
