/**
 * Resume where you left off (spec 18.46 RSM-001, math shared with RSM-008).
 *
 * The percentage is a hint, not the truth: it drifts with every edit. A saved text anchor wins when it
 * resolves, the percentage is the fallback, and a person is asked when two places fit equally well.
 */

import { nextFragment } from '../reading'
import { resolveAnchor, type TextAnchor } from '../anchors'

/** What a device saved for one document. */
export interface SavedPosition {
  percent: number
  anchor?: TextAnchor
}

export type ResumeSource = 'anchor' | 'percent' | 'ambiguous'

export interface ResumeView {
  docId: string
  /** Clamped 0 to 100. */
  percent: number
  /** Word the reader starts on, from the shared fragment math. */
  fromWord: number
  done: boolean
  source: ResumeSource
  /** True when the place was guessed and the reader must be told. */
  estimated: boolean
  /** Note key under the title. */
  noteKey: 'resumedAt' | 'positionEstimated' | 'start'
  noteParams: Record<string, string>
}

/**
 * Where opening this document should land (RSM-001 rules 1 to 4).
 *
 * Anchor first. Ambiguous never guesses: it keeps the percentage and marks it estimated, because two
 * places fit equally well and only the person can say which one they meant.
 */
export function resumeView(docId: string, content: string, saved: SavedPosition): ResumeView {
  let percent = saved.percent
  let source: ResumeSource = 'percent'
  let estimated = false

  if (saved.anchor) {
    const found = resolveAnchor(content, saved.anchor)
    if (found.kind === 'found' && content.length > 0) {
      percent = (found.start / content.length) * 100
      source = 'anchor'
    } else if (found.kind === 'ambiguous') {
      source = 'ambiguous'
      estimated = true
    } else {
      estimated = true
    }
  }

  const fragment = nextFragment({ content, position: percent }, 1)
  return {
    docId,
    percent: fragment.position,
    fromWord: fragment.fromWord,
    done: fragment.done,
    source,
    estimated,
    noteKey: fragment.position === 0 ? 'start' : estimated ? 'positionEstimated' : 'resumedAt',
    noteParams: { percent: String(Math.round(fragment.position)) },
  }
}

/** Rule 6: save after two seconds of no scrolling, or immediately on leaving. Never on every scroll. */
export const SAVE_DEBOUNCE_MS = 2000

export function shouldSave(nowMs: number, lastScrollMs: number, leaving = false): boolean {
  if (leaving) return true
  return nowMs - lastScrollMs >= SAVE_DEBOUNCE_MS
}

/** One queued offline save. */
export interface QueuedSave {
  docId: string
  percent: number
  savedAt: number
}

/**
 * Rule 7: an offline position is queued and merged by newest timestamp, so reconnecting after three
 * saves applies one position, not three jumps.
 */
export function newestPerDoc(queue: readonly QueuedSave[]): QueuedSave[] {
  const byDoc = new Map<string, QueuedSave>()
  for (const save of queue) {
    const held = byDoc.get(save.docId)
    if (!held || save.savedAt > held.savedAt) byDoc.set(save.docId, save)
  }
  return [...byDoc.values()].sort((a, b) => a.savedAt - b.savedAt)
}
