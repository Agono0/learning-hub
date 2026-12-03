/**
 * Reading in the order of parts (spec 18/61 TKN-005).
 *
 * The next part opens at its first page, and a skip moves past it without pretending it was read: skipping is a
 * choice the reader makes, so the skipped part stays visible as not done rather than being quietly completed. A
 * keyboard user gets the same actions as a pointer user, and resuming puts the reader back in the part holding their
 * page instead of at the start of the list.
 */

import { partAt, type PageRange } from './split'
import type { PartDone } from './done'

/** The part after the one holding the page, or the first part not done when the page is between parts. */
export function nextPart(
  parts: readonly PageRange[],
  page: number,
  list: readonly PartDone[] = [],
): PageRange | null {
  const current = partAt(parts, page)
  if (current) {
    const index = parts.findIndex((part) => part.id === current.id)
    return parts[index + 1] ?? null
  }
  return parts.find((part) => !list.find((entry) => entry.id === part.id)?.doneAt) ?? null
}

export function previousPart(parts: readonly PageRange[], page: number): PageRange | null {
  const current = partAt(parts, page)
  if (!current) return null
  const index = parts.findIndex((part) => part.id === current.id)
  return index > 0 ? parts[index - 1]! : null
}

/**
 * Where a skip lands: the part after the skipped one. The skipped part is returned too, so the caller can record that
 * it was passed over without marking it read.
 */
export function skipPart(
  parts: readonly PageRange[],
  id: string,
): { skipped: PageRange; to: PageRange | null } | null {
  const index = parts.findIndex((part) => part.id === id)
  if (index < 0) return null
  return { skipped: parts[index]!, to: parts[index + 1] ?? null }
}

/** Reordering moves one part to a new position; the ranges themselves are untouched, which is the point. */
export function reorder(parts: readonly PageRange[], id: string, toIndex: number): PageRange[] {
  const index = parts.findIndex((part) => part.id === id)
  if (index < 0) return [...parts]
  const without = parts.filter((part) => part.id !== id)
  const at = Math.max(0, Math.min(without.length, Math.trunc(toIndex)))
  return [...without.slice(0, at), parts[index]!, ...without.slice(at)]
}

export type ReaderAction = 'next' | 'previous' | 'skip' | 'open' | 'none'

/** The keyboard, mapped once so a shortcut and a button cannot drift apart. */
export function keyAction(key: string, shift = false): ReaderAction {
  if (key === 'ArrowDown' || key === 'j') return 'next'
  if (key === 'ArrowUp' || key === 'k') return 'previous'
  if (key === 'Enter' || key === ' ') return 'open'
  if (key === 's' || (key === 'ArrowRight' && shift)) return 'skip'
  return 'none'
}

/**
 * Where to resume. A page inside a part resumes there; a page before every part opens the first part; a page past the
 * end opens the first part that is still not done, and the last part when everything is done, because an empty reader
 * is not a helpful place to leave someone.
 */
export function resumeAt(
  parts: readonly PageRange[],
  page: number,
  list: readonly PartDone[] = [],
): { part: PageRange; page: number } | null {
  if (parts.length === 0) return null
  const current = partAt(parts, page)
  if (current) return { part: current, page }
  if (page < parts[0]!.start) return { part: parts[0]!, page: parts[0]!.start }
  const open = parts.find((part) => !list.find((entry) => entry.id === part.id)?.doneAt)
  const target = open ?? parts[parts.length - 1]!
  return { part: target, page: target.start }
}

/**
 * The next part that is not done, so a reader who already read the part after this one is not sent
 * back into it. Reading resumes from the part holding the page; a page between parts starts the walk
 * at the first part that begins after it.
 */
export function nextOpenPart(
  parts: readonly PageRange[],
  page: number,
  list: readonly PartDone[] = [],
): PageRange | null {
  const current = partAt(parts, page)
  const afterCurrent = current ? parts.findIndex((part) => part.id === current.id) + 1 : 0
  const start = current ? afterCurrent : parts.findIndex((part) => part.start > page)
  for (let index = Math.max(0, start); index < parts.length; index += 1) {
    const part = parts[index]!
    if (!list.find((entry) => entry.id === part.id)?.doneAt) return part
  }
  return null
}
