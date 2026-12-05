/**
 * Live cursor payload, throttle and display rules (COL-003).
 *
 * Offsets are block-local, never document-wide, because a block is the merge unit.
 */
export const CURSOR_THROTTLE_MS = 50
export const CURSOR_HIDE_AFTER_MS = 5_000
export const NAME_LABEL_MAX = 24
export const MAX_EDGE_ARROWS = 3

export interface CursorUpdate {
  userId: string
  blockId: string
  anchor: number
  head: number
  updatedAt: number
}

/** A cursor with no update for 5 s is hidden, but the person stays in the participant list. */
export function cursorVisible(update: Pick<CursorUpdate, 'updatedAt'>, now: number): boolean {
  return now - update.updatedAt < CURSOR_HIDE_AFTER_MS
}

/** The label truncates at 24 characters with an ellipsis (counted in characters, not UTF-16 units). */
export function clampLabel(name: string, max = NAME_LABEL_MAX): string {
  const chars = Array.from(name.trim())
  return chars.length <= max ? chars.join('') : `${chars.slice(0, max - 1).join('')}\u2026`
}

/** Initials for a label that does not fit, or an avatar: first letters of the first two words. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = Array.from(words[0] ?? '?')[0] ?? '?'
  const second = words.length > 1 ? (Array.from(words[1]!)[0] ?? '') : ''
  return `${first}${second}`.toLocaleUpperCase()
}

/** True when the block is too narrow for the full label, so initials and colour show instead. */
export function labelFits(blockWidthPx: number, label: string, charPx = 7): boolean {
  return blockWidthPx >= Array.from(label).length * charPx + 12
}

/**
 * Sends one message per window, and always sends the last position once input stops.
 * `push` says whether to send now; `flush` is called by a timer after the window and returns the
 * held position, if any.
 */
export function createCursorThrottle<T>(windowMs = CURSOR_THROTTLE_MS) {
  let lastSentAt = Number.NEGATIVE_INFINITY
  let held: T | null = null
  return {
    push(value: T, now: number): T | null {
      if (now - lastSentAt >= windowMs) {
        lastSentAt = now
        held = null
        return value
      }
      held = value
      return null
    },
    flush(now: number): T | null {
      if (held === null || now - lastSentAt < windowMs) return null
      const out = held
      held = null
      lastSentAt = now
      return out
    },
    /** Milliseconds until `flush` may send the held value, or null when nothing is held. */
    pendingIn(now: number): number | null {
      return held === null ? null : Math.max(0, windowMs - (now - lastSentAt))
    },
  }
}

export interface EdgeCursor {
  userId: string
  /** Vertical distance in px from the viewport centre; negative is above. */
  offsetY: number
}

/** Off-screen cursors become direction arrows at the viewport edge: at most 3, nearest first. */
export function edgeArrows(cursors: readonly EdgeCursor[]) {
  return [...cursors]
    .sort((a, b) => Math.abs(a.offsetY) - Math.abs(b.offsetY) || a.userId.localeCompare(b.userId))
    .slice(0, MAX_EDGE_ARROWS)
    .map((c) => ({
      userId: c.userId,
      direction: c.offsetY < 0 ? ('up' as const) : ('down' as const),
    }))
}
