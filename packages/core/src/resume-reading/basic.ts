/**
 * RSM-001: resume where the reader left off, anchor first and percentage as a
 * labelled fallback, with a save that waits for quiet.
 */
import { resolveAnchor, type TextAnchor } from '../anchors'
import { clampPercent, SAVE_IDLE_MS, type ReadingPosition } from './types'

export interface ResumePoint {
  /** Word to start at, for `nextFragment`. */
  fromWord: number
  percent: number
  /** How the place was found, so the reader can be told which. */
  found: 'anchor' | 'percent'
  /** RSM-001 rule 4: a percentage fallback means the position is estimated. */
  estimated: boolean
}

export function resumePoint(
  doc: string,
  totalWords: number,
  position: Pick<ReadingPosition, 'percent' | 'anchor'>,
): ResumePoint {
  const words = Math.max(0, Math.trunc(totalWords) || 0)
  const percent = clampPercent(position.percent)
  const fromPercent = Math.min(words, Math.floor((percent / 100) * words))
  if (position.anchor && doc) {
    const found = resolveAnchor(doc, position.anchor)
    // STB-002: an ambiguous anchor is never guessed. Only a single confident hit
    // counts as found; an ambiguous or orphaned anchor falls back to the
    // percentage, which the caller then labels estimated.
    if (found.kind === 'found') {
      const prefix = doc.slice(0, found.start)
      const wordsBefore = prefix.trim() ? prefix.trim().split(/\s+/).length : 0
      return {
        fromWord: Math.min(words, wordsBefore),
        percent: words > 0 ? (wordsBefore / words) * 100 : percent,
        found: 'anchor',
        estimated: false,
      }
    }
  }
  return { fromWord: fromPercent, percent, found: 'percent', estimated: true }
}

/**
 * RSM-001 rule 6: a scroll sets a pending position, the save happens when the
 * reader stops, and leaving saves at once. One save per quiet period, not one per
 * scroll event.
 */
export interface PendingSave {
  position: Pick<ReadingPosition, 'percent' | 'anchor'>
  since: number
}

export function noteScroll(position: PendingSave['position'], now: number): PendingSave {
  // The newest position replaces the old one and restarts the quiet period.
  return { position, since: now }
}

export function dueSave(pending: PendingSave | null, now: number): PendingSave['position'] | null {
  if (!pending) return null
  return now - pending.since >= SAVE_IDLE_MS ? pending.position : null
}

/** RSM-001 rule 7: an offline position merges by newest timestamp. */
export function mergeOfflinePosition(
  local: ReadingPosition | null,
  remote: ReadingPosition | null,
): ReadingPosition | null {
  if (!local) return remote
  if (!remote) return local
  return local.updatedAt >= remote.updatedAt ? local : remote
}

export type { TextAnchor }
