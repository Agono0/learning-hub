/**
 * Previous and next section (spec 18/48 OTL-007).
 *
 * One call behind the buttons, the shortcuts and the mobile controls, so all three land in the same place. The
 * ends are real states, not silent no-ops: at the first section there is no previous one, and the caller says
 * so instead of moving the reader somewhere unexpected. A jump is announced, because a reader who cannot see
 * the page move needs to hear that it did.
 */
import type { OutlineEntry } from './build'

export type JumpDirection = 'prev' | 'next'

export interface JumpKey {
  altKey: boolean
  key: string
}

/** Alt with the arrow keys, the proposal in the spec. */
export function jumpKey(event: JumpKey): JumpDirection | null {
  if (!event.altKey) return null
  if (event.key === 'ArrowLeft') return 'prev'
  if (event.key === 'ArrowRight') return 'next'
  return null
}

export type JumpResult =
  | { kind: 'jumped'; id: string; title: string; index: number }
  | { kind: 'edge'; edge: 'start' | 'end' }

/** Move one section. With no current section, next starts at the first and prev reports the start. */
export function jumpSection(
  entries: readonly OutlineEntry[],
  currentId: string | null,
  direction: JumpDirection,
): JumpResult {
  if (entries.length === 0) return { kind: 'edge', edge: direction === 'next' ? 'end' : 'start' }
  const index = currentId === null ? -1 : entries.findIndex((e) => e.id === currentId)
  const target = direction === 'next' ? index + 1 : index - 1
  if (index === -1) {
    return direction === 'next'
      ? { kind: 'jumped', id: entries[0]!.id, title: entries[0]!.title, index: 0 }
      : { kind: 'edge', edge: 'start' }
  }
  const entry = entries[target]
  if (entry === undefined) return { kind: 'edge', edge: direction === 'next' ? 'end' : 'start' }
  return { kind: 'jumped', id: entry.id, title: entry.title, index: target }
}

/** What to announce after a jump, or null when there is nothing to say. */
export function announceJump(result: JumpResult): { key: string; title?: string } | null {
  if (result.kind === 'edge') {
    return { key: result.edge === 'start' ? 'l6.outline.atStart' : 'l6.outline.atEnd' }
  }
  return { key: 'l6.outline.jumped', title: result.title }
}

/** The mobile controls: a button is there when it would do something. */
export function jumpButtons(
  entries: readonly OutlineEntry[],
  currentId: string | null,
): { prev: boolean; next: boolean } {
  if (entries.length === 0) return { prev: false, next: false }
  const index = currentId === null ? -1 : entries.findIndex((e) => e.id === currentId)
  return { prev: index > 0, next: index < entries.length - 1 }
}
