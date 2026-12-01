/**
 * Resuming a document where the reader left off (spec 18/46 RSM-001).
 *
 * A percentage is the one thing every reader can store and every device can compare, but it drifts the moment
 * the text is edited, so a position also carries a text anchor. The anchor wins when it still resolves; when
 * it does not, the percentage is used and the reader is told the position was estimated rather than being
 * dropped somewhere silently. Saving waits for the scroll to settle, because a save on every scroll event is
 * a write storm for a number nobody reads until the document is opened again.
 */
import { resolveAnchor, type TextAnchor } from '../anchors'

/** A position is written once the page has been still for this long, and on leaving. */
export const RESUME_SAVE_IDLE_MS = 2000

/** Another device this far ahead is far enough to ask rather than jump (RSM-001 rule 5). */
export const FAR_AHEAD_PERCENT = 20

export function clampPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.min(100, Math.max(0, percent))
}

/** The word a percentage starts at: half of a 1000 word text is word 500. */
export function startWordFor(percent: number, totalWords: number): number {
  const total = Math.max(0, Math.floor(totalWords))
  return Math.min(total, Math.floor((clampPercent(percent) / 100) * total))
}

export interface ResumePoint {
  /** The percentage to open at. */
  percent: number
  /** True when the anchor was lost and the percentage is an estimate. */
  estimated: boolean
  /** True when the anchor fits two places equally well, so the reader should be asked. */
  ambiguous: boolean
}

export interface ResumeInput {
  /** The stored percentage, 0 to 100. */
  percent: number
  /** The stored anchor, when there is one. */
  anchor?: TextAnchor | null
  /** The document text as it is now. */
  text: string
}

/** Where to open: the anchor when it resolves, the percentage otherwise. */
export function resumePoint(input: ResumeInput): ResumePoint {
  const stored = clampPercent(input.percent)
  if (!input.anchor || input.text === '')
    return { percent: stored, estimated: false, ambiguous: false }
  const resolution = resolveAnchor(input.text, input.anchor)
  if (resolution.kind === 'found' && input.text.length > 0) {
    return {
      percent: clampPercent((resolution.start / input.text.length) * 100),
      estimated: false,
      ambiguous: false,
    }
  }
  return { percent: stored, estimated: true, ambiguous: resolution.kind === 'ambiguous' }
}

/** Whether another device's position is far enough ahead to offer a choice instead of jumping. */
export function farAheadPrompt(localPercent: number, remotePercent: number): boolean {
  const local = clampPercent(localPercent)
  const remote = clampPercent(remotePercent)
  return remote - local >= FAR_AHEAD_PERCENT
}

/** Whether a position should be written now: only when the reader stopped moving. */
export function shouldSavePosition(idleMs: number, scrolling: boolean): boolean {
  return !scrolling && idleMs >= RESUME_SAVE_IDLE_MS
}

/** The catalog key of the notice shown when the position had to be estimated. */
export const POSITION_ESTIMATED_KEY = 'l6.reader.resume.estimated'

/** The catalog key of the note shown when a document opens at a saved position. */
export const RESUMED_NOTE_KEY = 'l6.reader.resume.note'

/** The catalog key of the action that clears the saved position and starts at the top. */
export const START_OVER_KEY = 'l6.reader.resume.startOver'
