/**
 * Other members' cursors in mixed text (spec 09 COL-1211). A cursor position is a logical offset
 * into the text, never a screen position. The label sits on the logical start side of the caret,
 * a caret at a direction boundary is drawn on the side of the character being typed, two cursors at
 * one offset are drawn two pixels apart, and a label hides after three seconds without movement.
 */
import { firstStrongDirection, type ResolvedDirection } from './direction'

export const CURSOR_STACK_PX = 2
export const CURSOR_LABEL_HIDE_MS = 3_000

export interface RemoteCursor {
  memberId: string
  /** A logical offset: the count of code points before the caret. */
  offset: number
  movedAtMs: number
}

/** The logical offset a visual index lands on, walking the string once. */
export function logicalOffset(text: string, visualIndex: number): number {
  let offset = 0
  for (const _ of text) {
    if (offset >= visualIndex) break
    offset += 1
  }
  return offset
}

/** Which side of the caret the label sits on, in the direction of the text. */
export function labelSide(direction: ResolvedDirection): 'start' | 'end' {
  return direction === 'rtl' ? 'end' : 'start'
}

/** At a direction boundary the caret follows the character being typed. */
export function caretSide(typedCharacter: string): ResolvedDirection {
  return firstStrongDirection(typedCharacter) ?? 'ltr'
}

/** Cursors at one offset are drawn two pixels apart, in the order they arrived. */
export function stackCursors(cursors: readonly RemoteCursor[]): {
  memberId: string
  offset: number
  dx: number
}[] {
  const seen = new Map<number, number>()
  return cursors.map((cursor) => {
    const count = seen.get(cursor.offset) ?? 0
    seen.set(cursor.offset, count + 1)
    return { memberId: cursor.memberId, offset: cursor.offset, dx: count * CURSOR_STACK_PX }
  })
}

/** A label is shown while the member moved within the last three seconds. */
export function showsLabel(cursor: RemoteCursor, nowMs: number): boolean {
  return nowMs - cursor.movedAtMs < CURSOR_LABEL_HIDE_MS
}
