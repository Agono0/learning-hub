/**
 * Reading in the order of the parts (spec 18.61 TKN-005).
 *
 * The order is the part order, which is page order unless the reader moved a
 * part. "Next" is the next part that is not done, so a reader who already read
 * part B is not sent back into it; skipping is the same walk with the current
 * part excluded.
 */

import type { DoneMap } from './done'
import { isDone } from './done'

export interface OrderedPart {
  id: string
  start: number
  end: number
}

/**
 * Rule 1, 2 and 5: the next part after the current one. Reading resumes where
 * the page is, so a part the reader is standing inside counts as current.
 */
export function nextPart<T extends OrderedPart>(
  parts: T[],
  currentId: string | null,
  opts: { done?: DoneMap; currentPage?: number; skipDone?: boolean } = {},
): T | null {
  const done = opts.done ?? {}
  const currentPage = opts.currentPage ?? 0
  const skipDone = opts.skipDone ?? true
  const current = currentId === null ? -1 : parts.findIndex((part) => part.id === currentId)
  const start = current >= 0 ? current + 1 : parts.findIndex((part) => currentPage < part.end)
  if (start < 0) return null
  for (let i = start; i < parts.length; i += 1) {
    const part = parts[i]
    if (!skipDone || !isDone(part, done, currentPage)) return part
  }
  return null
}

/** Rule 3: an order edit. Unknown ids are ignored and parts left out keep their old order at the end. */
export function reorder<T extends { id: string }>(parts: T[], ids: string[]): T[] {
  const seen = new Set<string>()
  const ordered: T[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    const part = parts.find((candidate) => candidate.id === id)
    if (!part) continue
    seen.add(id)
    ordered.push(part)
  }
  for (const part of parts) if (!seen.has(part.id)) ordered.push(part)
  return ordered
}

/** Rule 5: where reading resumes, which is the part holding the page, else the next one that starts after it. */
export function resumePart<T extends OrderedPart>(parts: T[], page: number): T | null {
  const inside = parts.find((part) => page >= part.start && page <= part.end)
  if (inside) return inside
  return parts.find((part) => part.start > page) ?? null
}
