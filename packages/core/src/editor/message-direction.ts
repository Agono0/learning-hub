/**
 * Direction in comments and room chat (spec 09 COL-1215). A comment or a chat message picks its
 * direction from its first strong letter, a name inside a message keeps its own direction, a
 * mention chip keeps the direction of the name it carries, and a room message holds at most five
 * hundred characters, counted as string length.
 */
import { firstStrongDirection, type ResolvedDirection } from './direction'

export const MAX_ROOM_MESSAGE_CHARS = 500

/** The direction one message draws in. */
export function messageDirection(text: string): ResolvedDirection {
  return firstStrongDirection(text) ?? 'ltr'
}

/** A mention chip follows the direction of the name it carries, not of the message around it. */
export function mentionChipDirection(name: string): ResolvedDirection {
  return firstStrongDirection(name) ?? 'ltr'
}

export type MessageProblem = 'message.length'

/** What refuses a room message, or null when it may be sent. */
export function messageProblem(text: string): MessageProblem | null {
  if (text.length > MAX_ROOM_MESSAGE_CHARS) return 'message.length'
  return null
}

/** The side a bubble sits on, following the message's own direction. */
export function bubbleSide(direction: ResolvedDirection): 'start' | 'end' {
  return direction === 'rtl' ? 'end' : 'start'
}
