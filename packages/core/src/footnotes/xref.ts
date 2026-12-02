/**
 * FTR-003: jumping inside a document keeps a back stack of ten places, so a
 * reader who follows three cross references can come back three times.
 */
import { BACK_STACK_DEPTH } from './types'

export interface Place {
  /** Where in the document: a page, or a character offset, or both. */
  page?: number
  offset?: number
}

export interface BackStack {
  entries: Place[]
}

export function emptyStack(): BackStack {
  return { entries: [] }
}

/** Push where we were, keeping the newest ten. */
export function pushPlace(stack: BackStack, place: Place): BackStack {
  return { entries: [...stack.entries, place].slice(-BACK_STACK_DEPTH) }
}

/** Take the last place back, or null when there is nowhere to go. */
export function popPlace(stack: BackStack): { stack: BackStack; place: Place | null } {
  if (stack.entries.length === 0) return { stack, place: null }
  const place = stack.entries[stack.entries.length - 1]!
  return { stack: { entries: stack.entries.slice(0, -1) }, place }
}

/** FTR-003 rule 5: a link that leads nowhere says so instead of moving the reader. */
export function brokenLinkNotice(): {
  key: 'footnotes.link.missing'
  params: Record<string, never>
} {
  return { key: 'footnotes.link.missing', params: {} }
}
